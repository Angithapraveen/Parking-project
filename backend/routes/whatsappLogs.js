/**
 * WhatsApp Logs Route
 * GET /api/whatsapp-logs
 * Fetches WhatsApp logs with location-based filtering and pagination
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { validateLocationAccess } = require('../utils/locationValidator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/whatsapp-logs
 * Get WhatsApp logs with location-based filtering and pagination
 * Query Parameters:
 * - phone (string, optional): Partial match on phone number
 * - messageType (INCOMING | OUTGOING, optional)
 * - status (SENT | DELIVERED | FAILED, optional)
 * - page (number, default 1)
 * - limit (number, default 50)
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id || req.user.Id;
    const { phone, messageType, status, page = 1, limit = 50 } = req.query;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    // Validate pagination parameters
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;
    const offset = (pageNum - 1) * limitNum;

    if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters'
      });
    }

    // Get user's mapped locations
    const locationValidation = await validateLocationAccess(userId, null);
    if (!locationValidation.valid || locationValidation.userLocationIds.length === 0) {
      return res.json({
        success: true,
        data: [],
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: 0
        }
      });
    }

    // Build the query with location filtering
    // Only include logs that have a ParkingRecordId (so we can filter by location)
    // Use LEFT JOIN for VehicleMaster so vehicle can be null
    let query = `
      SELECT
        wal.LogId,
        wal.PhoneNumber,
        wal.MessageType,
        wal.MessageText,
        wal.Status,
        wal.CreatedAt,
        vm.VehicleNumber
      FROM WhatsAppActivityLog wal
      INNER JOIN ParkingTransaction pt
        ON wal.ParkingRecordId = pt.Id
      INNER JOIN ParkingSlotMaster ps
        ON pt.SlotId = ps.Id
      INNER JOIN UserLocationMapping ulm
        ON ps.LocationId = ulm.LocationId AND ulm.UserId = $1
      LEFT JOIN VehicleMaster vm
        ON pt.VehicleId = vm.Id
      WHERE 1=1
    `;

    const params = [userId];
    let paramCount = params.length;

    // Add filters
    if (phone) {
      paramCount++;
      query += ` AND wal.PhoneNumber ILIKE $${paramCount}`;
      params.push(`%${phone}%`);
    }

    if (messageType && ['INCOMING', 'OUTGOING'].includes(messageType.toUpperCase())) {
      paramCount++;
      query += ` AND wal.MessageType = $${paramCount}`;
      params.push(messageType.toUpperCase());
    }

    if (status && ['SENT', 'DELIVERED', 'FAILED'].includes(status.toUpperCase())) {
      paramCount++;
      query += ` AND wal.Status = $${paramCount}`;
      params.push(status.toUpperCase());
    }

    // Get total count for pagination
    const countQuery = query.replace(
      /SELECT[\s\S]*?FROM/,
      'SELECT COUNT(DISTINCT wal.LogId) as total FROM'
    ).replace(/ORDER BY[\s\S]*$/, '');

    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0]?.total || 0);

    // Add ordering and pagination
    query += ` ORDER BY wal.CreatedAt DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limitNum, offset);

    // Execute query
    const result = await pool.query(query, params);

    // Format response data
    const logs = result.rows.map(row => ({
      logId: row.LogId || row.logid,
      dateTime: row.CreatedAt || row.createdat,
      phoneNumber: row.PhoneNumber || row.phonenumber,
      type: row.MessageType || row.messagetype,
      message: row.MessageText || row.messagetext,
      vehicle: row.VehicleNumber || row.vehiclenumber || null,
      status: row.Status || row.status
    }));

    res.json({
      success: true,
      data: logs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: total
      }
    });
  } catch (error) {
    console.error('Get WhatsApp logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch WhatsApp logs'
    });
  }
});

module.exports = router;
