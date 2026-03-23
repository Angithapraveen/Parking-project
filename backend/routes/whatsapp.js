/**
 * WhatsApp Activity Log Routes
 * Handles WhatsApp message logging and retrieval
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes (except webhook verification) require authentication
// Note: In a real app, the POST /api/whatsapp/webhook would handle the actual data
// without the authenticateToken middleware, as it comes from Facebook.

/**
 * GET /api/whatsapp/webhook
 * Webhook verification for WhatsApp Cloud API
 */
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      console.log('WEBHOOK_VERIFIED');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

router.use(authenticateToken);

/**
 * GET /api/whatsapp/config
 * Get WhatsApp QR configuration for a driver
 */
router.get('/config', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.id || req.user.Id || req.user.userId;
    
    console.log('--- FETCHING QR CONFIG ---', { userId, locationId });

    if (!userId || !locationId) {
      return res.status(400).json({ success: false, message: 'User ID and Location ID are required' });
    }

    // Explicitly use numeric IDs as requested
    const driverId = userId;
    const Premises = locationId; // Use locationId for premises field

    const whatsappPhone = (process.env.WHATSAPP_PHONE_NUMBER || '').replace(/\D/g, '');
    const message = `My car needs to be parked.\n\nParking request\nPremises: ${locationId}\nDriver: ${driverId}`;
    
    const encodedPhone = encodeURIComponent(whatsappPhone);
    const encodedMessage = encodeURIComponent(message);
    
    const whatsappUrl = `https://api.whatsapp.com/send/?phone=${encodedPhone}&text=${encodedMessage}&type=phone_number&app_absent=0`;

    const responseData = {
      driverId: driverId,
      locationId: parseInt(locationId),
      whatsappPhone: whatsappPhone,
      message: message,
      whatsappUrl: whatsappUrl
    };

    console.log('--- QR CONFIG COMPLETED ---', responseData);

    res.json({
      success: true,
      data: responseData
    });
  } catch (error) {
    console.error('CRITICAL: QR config error', error);
    res.status(500).json({ success: false, message: 'Internal server error while fetching QR configuration' });
  }
});

/**
 * GET /api/whatsapp/logs
 * Get WhatsApp activity logs (with filters)
 */
router.get('/logs', async (req, res) => {
  try {
    const { phoneNumber, messageType, status, parkingRecordId, startDate, endDate } = req.query;
    
    let query = `
      SELECT 
        w.*,
        pt.Id as TransactionId,
        v.VehicleNumber,
        v.CustomerName
      FROM WhatsAppActivityLog w
      LEFT JOIN ParkingTransaction pt ON w.ParkingRecordId = pt.Id
      LEFT JOIN VehicleMaster v ON pt.VehicleId = v.Id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;

    if (phoneNumber) {
      paramCount++;
      query += ` AND w.PhoneNumber = $${paramCount}`;
      params.push(phoneNumber);
    }

    if (messageType) {
      paramCount++;
      query += ` AND w.MessageType = $${paramCount}`;
      params.push(messageType);
    }

    if (status) {
      paramCount++;
      query += ` AND w.Status = $${paramCount}`;
      params.push(status);
    }

    if (parkingRecordId) {
      paramCount++;
      query += ` AND w.ParkingRecordId = $${paramCount}`;
      params.push(parkingRecordId);
    }

    if (startDate) {
      paramCount++;
      query += ` AND w.CreatedAt >= $${paramCount}`;
      params.push(startDate);
    }

    if (endDate) {
      paramCount++;
      query += ` AND w.CreatedAt <= $${paramCount}`;
      params.push(endDate);
    }

    query += ' ORDER BY w.CreatedAt DESC LIMIT 1000';

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get WhatsApp logs error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch WhatsApp logs' });
  }
});

/**
 * POST /api/whatsapp/logs
 * Create WhatsApp activity log entry
 */
router.post('/logs', [
  body('phoneNumber').notEmpty().withMessage('Phone number is required'),
  body('messageType').isIn(['INCOMING', 'OUTGOING']).withMessage('Invalid message type'),
  body('messageText').notEmpty().withMessage('Message text is required'),
  body('status').isIn(['SENT', 'DELIVERED', 'FAILED']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { phoneNumber, messageType, messageText, parkingRecordId, status } = req.body;

    const result = await pool.query(
      `INSERT INTO WhatsAppActivityLog 
       (PhoneNumber, MessageType, MessageText, ParkingRecordId, Status, CreatedAt)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       RETURNING *`,
      [phoneNumber, messageType, messageText, parkingRecordId || null, status]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Create WhatsApp log error:', error);
    res.status(500).json({ success: false, message: 'Failed to create WhatsApp log' });
  }
});

/**
 * GET /api/whatsapp/return-requests
 * Get all return requests (vehicles with ReturnRequested = true)
 * Includes location-based filtering for admin users
 */
router.get('/return-requests', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.userId || req.user.id || req.user.Id;
    
    // Get user's mapped locations for filtering
    const { validateLocationAccess } = require('../utils/locationValidator');
    const locationValidation = await validateLocationAccess(userId, locationId || null);
    
    if (!locationValidation.valid || locationValidation.userLocationIds.length === 0) {
      return res.json({ success: true, data: [] });
    }
    
    let query = `
      SELECT 
        pt.Id,
        pt.ReturnRequested,
        pt.ReturnRequestedAt as requested_at,
        pt.Status as transaction_status,
        pt.CheckOutTime as checkout_time,
        v.VehicleNumber as vehicle_number,
        v.Model as model,
        v.CustomerName as customer_name,
        v.CustomerPhone as customer_phone,
        ps.SlotNumber as slot_number,
        ps.FloorNo as floor_no,
        u.FullName as driver_name,
        CASE 
          WHEN pt.CheckOutTime IS NOT NULL THEN 'COMPLETED'
          WHEN pt.ReturnRequested = false AND pt.Status = 'ACTIVE' THEN 'APPROVED'
          WHEN pt.ReturnRequested = true THEN 'PENDING'
          ELSE 'PENDING'
        END as status
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      LEFT JOIN UserMaster u ON pt.DriverId = u.Id
      WHERE pt.ReturnRequestedAt IS NOT NULL
        AND (pt.ReturnRequested = true OR pt.ReturnRequestedAt > CURRENT_TIMESTAMP - INTERVAL '7 days')
        AND pt.Status IN ('ACTIVE', 'COMPLETED')
    `;
    
    const params = [];
    let paramCount = 0;

    // Apply location filter
    if (locationId) {
      // Validate specific location access
      if (!locationValidation.userLocationIds.includes(parseInt(locationId))) {
        return res.status(403).json({ 
          success: false, 
          message: 'Access denied to this location' 
        });
      }
      paramCount++;
      query += ` AND ps.LocationId = $${paramCount}`;
      params.push(locationId);
    } else {
      // Filter by all user's mapped locations
      const placeholders = locationValidation.userLocationIds.map((_, i) => `$${paramCount + i + 1}`).join(', ');
      query += ` AND ps.LocationId IN (${placeholders})`;
      params.push(...locationValidation.userLocationIds);
      paramCount += locationValidation.userLocationIds.length;
    }

    query += ' ORDER BY pt.ReturnRequestedAt DESC';

    const result = await pool.query(query, params);
    
    // Map results to ensure consistent snake_case keys
    const returnRequests = result.rows.map(row => ({
      id: row.Id !== undefined ? row.Id : row.id,
      vehicle_number: row.vehicle_number !== undefined ? row.vehicle_number : (row.VehicleNumber !== undefined ? row.VehicleNumber : null),
      model: row.model !== undefined ? row.model : (row.Model !== undefined ? row.Model : null),
      customer_name: row.customer_name !== undefined ? row.customer_name : (row.CustomerName !== undefined ? row.CustomerName : null),
      customer_phone: row.customer_phone !== undefined ? row.customer_phone : (row.CustomerPhone !== undefined ? row.CustomerPhone : null),
      slot_number: row.slot_number !== undefined ? row.slot_number : (row.SlotNumber !== undefined ? row.SlotNumber : null),
      floor_no: row.floor_no !== undefined ? row.floor_no : (row.FloorNo !== undefined ? row.FloorNo : null),
      driver_name: row.driver_name !== undefined ? row.driver_name : (row.DriverName !== undefined ? row.DriverName : null),
      requested_at: row.requested_at !== undefined ? row.requested_at : (row.ReturnRequestedAt !== undefined ? row.ReturnRequestedAt : null),
      status: row.status || 'PENDING',
      return_requested: row.ReturnRequested !== undefined ? row.ReturnRequested : (row.return_requested !== undefined ? row.return_requested : true)
    }));
    
    res.json({ success: true, data: returnRequests });
  } catch (error) {
    console.error('Get return requests error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch return requests' });
  }
});

module.exports = router;
