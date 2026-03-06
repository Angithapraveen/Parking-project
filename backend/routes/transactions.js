/**
 * Parking Transaction Routes
 * Handles parking check-in, check-out, and transaction management
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { validateLocationAccess, buildLocationFilter } = require('../utils/locationValidator');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/transactions
 * Get all parking transactions (with filters)
 */
router.get('/', async (req, res) => {
  try {
    const { status, locationId, fromDate, toDate, search } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    let query = `
      SELECT 
        pt.Id as id,
        pt.VehicleId as vehicleid,
        pt.DriverId as driverid,
        pt.SlotId as slotid,
        pt.CheckInTime as checkintime,
        pt.CheckOutTime as checkouttime,
        pt.Status as status,
        pt.ReturnRequested as returnrequested,
        pt.Notes as notes,
        v.VehicleNumber as vehiclenumber,
        u.FullName as drivername,
        ps.SlotNumber as slotnumber,
        ps.FloorNo as floorno,
        ps.LocationId as locationid,
        pl.Name as locationname
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN UserMaster u ON pt.DriverId = u.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

    // Filter by location with access validation
    if (locationId) {
      const validation = await validateLocationAccess(userId, locationId);
      if (!validation.valid) {
        return res.status(403).json({
          success: false,
          message: 'Access denied to this location'
        });
      }
      paramCount++;
      query += ` AND ps.LocationId = $${paramCount}`;
      params.push(parseInt(locationId, 10));
    } else {
      // If no location specified, filter by user's assigned locations
      const locationFilter = await buildLocationFilter(userId);
      if (locationFilter.condition) {
        query += ` AND ${locationFilter.condition}`;
        params.push(...locationFilter.params);
        paramCount += locationFilter.params.length;
      }
    }

    if (status && (status === 'ACTIVE' || status === 'COMPLETED')) {
      paramCount++;
      query += ` AND pt.Status = $${paramCount}`;
      params.push(status);
    }

    if (fromDate) {
      paramCount++;
      query += ` AND pt.CheckInTime >= $${paramCount}`;
      params.push(fromDate);
    }

    if (toDate) {
      paramCount++;
      query += ` AND pt.CheckInTime <= $${paramCount}`;
      params.push(toDate + ' 23:59:59');
    }

    // Search filter (vehicle number or slot number)
    if (search && search.trim()) {
      paramCount++;
      query += ` AND (
        LOWER(v.VehicleNumber) LIKE $${paramCount} OR
        LOWER(ps.SlotNumber) LIKE $${paramCount}
      )`;
      params.push(`%${search.trim().toLowerCase()}%`);
    }

    query += ' ORDER BY pt.CheckInTime DESC LIMIT 1000';

    const result = await pool.query(query, params);

    // Map results and calculate duration
    const transactions = result.rows.map(row => {
      const checkIn = new Date(row.checkintime || row.CheckInTime);
      const checkOut = row.checkouttime || row.CheckOutTime ? new Date(row.checkouttime || row.CheckOutTime) : null;
      let duration = null;

      if (checkOut) {
        const diffMs = checkOut - checkIn;
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        duration = `${hours}h ${minutes}m`;
      } else if (row.status === 'ACTIVE' || row.Status === 'ACTIVE') {
        const diffMs = new Date() - checkIn;
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        duration = `${hours}h ${minutes}m (ongoing)`;
      }

      return {
        id: row.id !== undefined ? row.id : row.Id,
        vehicleid: row.vehicleid !== undefined ? row.vehicleid : row.VehicleId,
        driverid: row.driverid !== undefined ? row.driverid : row.DriverId,
        slotid: row.slotid !== undefined ? row.slotid : row.SlotId,
        checkintime: row.checkintime !== undefined ? row.checkintime : row.CheckInTime,
        checkouttime: row.checkouttime !== undefined ? row.checkouttime : row.CheckOutTime,
        status: row.status !== undefined ? row.status : row.Status,
        returnrequested: row.returnrequested !== undefined ? row.returnrequested : (row.ReturnRequested || false),
        notes: row.notes !== undefined ? row.notes : row.Notes,
        vehiclenumber: row.vehiclenumber !== undefined ? row.vehiclenumber : row.VehicleNumber,
        drivername: row.drivername !== undefined ? row.drivername : row.DriverName,
        slotnumber: row.slotnumber !== undefined ? row.slotnumber : row.SlotNumber,
        floorno: row.floorno !== undefined ? row.floorno : (row.FloorNo || 0),
        locationid: row.locationid !== undefined ? row.locationid : row.LocationId,
        locationname: row.locationname !== undefined ? row.locationname : row.LocationName,
        duration
      };
    });

    res.json({ success: true, data: transactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' });
  }
});

/**
 * GET /api/transactions/summary
 * Get transaction summary statistics
 */
router.get('/summary', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Build location filter
    let locationFilter = '';
    const params = [];
    let paramIndex = 1;

    if (locationId) {
      const validation = await validateLocationAccess(userId, locationId);
      if (!validation.valid) {
        return res.status(403).json({
          success: false,
          message: 'Access denied to this location'
        });
      }
      locationFilter = `WHERE ps.LocationId = $${paramIndex++}`;
      params.push(parseInt(locationId, 10));
    } else {
      const filter = await buildLocationFilter(userId);
      if (filter.condition) {
        locationFilter = `WHERE ${filter.condition}`;
        params.push(...filter.params);
        paramIndex += filter.params.length;
      }
    }

    // Today's date range
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Total transactions today
    const totalTodayQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      ${locationFilter}
      AND pt.CheckInTime >= $${paramIndex} AND pt.CheckInTime <= $${paramIndex + 1}
    `;
    const totalTodayParams = [...params, todayStart, todayEnd];
    const totalTodayResult = await pool.query(totalTodayQuery, totalTodayParams);
    const totalToday = parseInt(totalTodayResult.rows[0].count || 0, 10);

    // Active parkings
    const activeQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      ${locationFilter}
      AND pt.Status = 'ACTIVE'
    `;
    const activeResult = await pool.query(activeQuery, params);
    const activeCount = parseInt(activeResult.rows[0].count || 0, 10);

    // Completed parkings (today)
    const completedQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      ${locationFilter}
      AND pt.Status = 'COMPLETED'
      AND pt.CheckOutTime >= $${paramIndex} AND pt.CheckOutTime <= $${paramIndex + 1}
    `;
    const completedResult = await pool.query(completedQuery, totalTodayParams);
    const completedCount = parseInt(completedResult.rows[0].count || 0, 10);

    // Return requests count
    const returnRequestsQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      ${locationFilter}
      AND pt.ReturnRequested = true
      AND pt.Status = 'ACTIVE'
    `;
    const returnRequestsResult = await pool.query(returnRequestsQuery, params);
    const returnRequestsCount = parseInt(returnRequestsResult.rows[0].count || 0, 10);

    res.json({
      success: true,
      data: {
        totalToday,
        activeCount,
        completedCount,
        returnRequestsCount
      }
    });
  } catch (error) {
    console.error('Get transactions summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction summary'
    });
  }
});

/**
 * GET /api/transactions/active
 * Get all active parking transactions
 */
router.get('/active', async (req, res) => {
  try {
    const { locationId } = req.query;

    let query = `
      SELECT 
        pt.*,
        v.VehicleNumber, v.VehicleType, v.Color, v.Brand, v.Model, 
        v.CustomerPhone, v.CustomerName,
        u.FullName as DriverName,
        u.PhoneNumber as DriverPhone,
        u.Id as DriverId,
        ps.SlotNumber, ps.LocationId,
        pl.Name as LocationName
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN UserMaster u ON pt.DriverId = u.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
      WHERE pt.Status = 'ACTIVE'
    `;

    const params = [];
    if (locationId) {
      query += ' AND ps.LocationId = $1';
      params.push(locationId);
    }

    query += ' ORDER BY pt.CheckInTime DESC';

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get active transactions error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch active transactions' });
  }
});

/**
 * GET /api/transactions/:id
 * Get single transaction by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        pt.*,
        v.VehicleNumber, v.VehicleType, v.Color, v.Brand, v.Model, 
        v.CustomerPhone, v.CustomerName,
        u.FullName as DriverName,
        ps.SlotNumber, ps.LocationId,
        pl.Name as LocationName
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN UserMaster u ON pt.DriverId = u.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
      WHERE pt.Id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transaction' });
  }
});

/**
 * POST /api/transactions/checkin
 * Check-in a vehicle (create new parking transaction)
 */
router.post('/checkin', [
  body('vehicleId').isInt().withMessage('Valid vehicle ID is required'),
  body('slotId').isInt().withMessage('Valid slot ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { vehicleId, slotId, notes } = req.body;
    const driverId = req.user.id !== undefined ? req.user.id : req.user.Id;

    // Verify slot is available
    const slotCheck = await pool.query(
      'SELECT Status FROM ParkingSlotMaster WHERE Id = $1',
      [slotId]
    );

    if (slotCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Slot not found' });
    }

    const currentStatus = slotCheck.rows[0].Status || slotCheck.rows[0].status;
    if (currentStatus !== 'AVAILABLE') {
      return res.status(400).json({
        success: false,
        message: 'Slot is not available'
      });
    }

    // Check if vehicle already has active transaction
    const activeCheck = await pool.query(
      `SELECT Id FROM ParkingTransaction 
       WHERE VehicleId = $1 AND Status = 'ACTIVE'`,
      [vehicleId]
    );

    if (activeCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle already has an active parking transaction'
      });
    }

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Create parking transaction
      const transactionResult = await client.query(
        `INSERT INTO ParkingTransaction 
         (VehicleId, DriverId, SlotId, CheckInTime, Status, Notes)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP, 'ACTIVE', $4)
         RETURNING *`,
        [vehicleId, driverId, slotId, notes || null]
      );

      // Update slot status to OCCUPIED
      await client.query(
        `UPDATE ParkingSlotMaster 
         SET Status = 'OCCUPIED', UpdatedAt = CURRENT_TIMESTAMP
         WHERE Id = $1`,
        [slotId]
      );

      await client.query('COMMIT');

      res.status(201).json({ success: true, data: transactionResult.rows[0] });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ success: false, message: 'Failed to check-in vehicle' });
  }
});

/**
 * POST /api/transactions/:id/checkout
 * Check-out a vehicle (complete parking transaction)
 */
router.post('/:id/checkout', async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    // Get transaction details
    const transactionResult = await pool.query(
      `SELECT pt.*, ps.Id as SlotId 
       FROM ParkingTransaction pt
       JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
       WHERE pt.Id = $1`,
      [id]
    );

    if (transactionResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const transaction = transactionResult.rows[0];

    if (transaction.Status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'Transaction is not active'
      });
    }

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Update transaction
      const updateResult = await client.query(
        `UPDATE ParkingTransaction 
         SET CheckOutTime = CURRENT_TIMESTAMP, 
             Status = 'COMPLETED',
             Notes = COALESCE($1, Notes),
             UpdatedAt = CURRENT_TIMESTAMP
         WHERE Id = $2
         RETURNING *`,
        [notes || null, id]
      );

      // Update slot status to AVAILABLE
      await client.query(
        `UPDATE ParkingSlotMaster 
         SET Status = 'AVAILABLE', UpdatedAt = CURRENT_TIMESTAMP
         WHERE Id = $1`,
        [transaction.SlotId]
      );

      await client.query('COMMIT');

      res.json({ success: true, data: updateResult.rows[0] });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ success: false, message: 'Failed to check-out vehicle' });
  }
});

/**
 * POST /api/transactions/:id/request-return
 * Request vehicle return (for WhatsApp integration)
 */
router.post('/:id/request-return', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE ParkingTransaction 
       SET ReturnRequested = true, 
           ReturnRequestedAt = CURRENT_TIMESTAMP,
           UpdatedAt = CURRENT_TIMESTAMP
       WHERE Id = $1 AND Status = 'ACTIVE'
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Active transaction not found'
      });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Request return error:', error);
    res.status(500).json({ success: false, message: 'Failed to request return' });
  }
});

/**
 * PUT /api/transactions/:id
 * Update transaction (Admin only - for cancellation, etc.)
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    // Only admin can update transactions
    if (req.user.RoleName !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const result = await pool.query(
      `UPDATE ParkingTransaction 
       SET Status = $1, Notes = COALESCE($2, Notes), UpdatedAt = CURRENT_TIMESTAMP
       WHERE Id = $3
       RETURNING *`,
      [status, notes || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // If cancelled, free up the slot
    if (status === 'CANCELLED') {
      await pool.query(
        `UPDATE ParkingSlotMaster 
         SET Status = 'AVAILABLE', UpdatedAt = CURRENT_TIMESTAMP
         WHERE Id = $1`,
        [result.rows[0].SlotId]
      );
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to update transaction' });
  }
});

/**
 * POST /api/transactions/:id/approve-return
 * Approve return request (Admin only)
 */
router.post('/:id/approve-return', async (req, res) => {
  try {
    const { id } = req.params;

    // Only admin can approve return requests
    if (req.user.RoleName !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const result = await pool.query(
      `UPDATE ParkingTransaction 
       SET ReturnRequested = false,
           ReturnRequestedAt = NULL,
           UpdatedAt = CURRENT_TIMESTAMP
       WHERE Id = $1 AND Status = 'ACTIVE' AND ReturnRequested = true
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Return request not found or already processed'
      });
    }

    res.json({ success: true, data: result.rows[0], message: 'Return request approved' });
  } catch (error) {
    console.error('Approve return request error:', error);
    res.status(500).json({ success: false, message: 'Failed to approve return request' });
  }
});

module.exports = router;
