/**
 * Dashboard Routes
 * Clean implementation based on database schema
 * 
 * All APIs accept:
 * - userId (from JWT)
 * - locationId (from query param)
 * 
 * If locationId provided: filter by that location
 * If no locationId: filter by ALL locations mapped to user
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { validateLocationAccess, buildLocationFilter } = require('../utils/locationValidator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/dashboard/stats?locationId=
 * Get dashboard statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (!locationId) {
      return res.status(400).json({
        success: false,
        message: 'locationId is required'
      });
    }

    // Validate location access
    const validation = await validateLocationAccess(userId, locationId);
    if (!validation.valid) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied to this location' 
      });
    }

    // Individual queries for accurate dashboard stats per location
    const availableSlotsQuery = "SELECT COUNT(*) FROM ParkingSlotMaster WHERE LocationId = $1 AND Status = 'AVAILABLE'";
    const occupiedSlotsQuery = "SELECT COUNT(*) FROM ParkingSlotMaster WHERE LocationId = $1 AND Status = 'OCCUPIED'";
    
    const activeParkingsQuery = `
      SELECT COUNT(*) 
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE pt.Status = 'ACTIVE' AND ps.LocationId = $1
    `;

    const totalVehiclesQuery = `
      SELECT COUNT(DISTINCT pt.VehicleId) 
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE ps.LocationId = $1
    `;

    const [availableSlots, occupiedSlots, activeParkings, totalVehicles] = await Promise.all([
      pool.query(availableSlotsQuery, [locationId]),
      pool.query(occupiedSlotsQuery, [locationId]),
      pool.query(activeParkingsQuery, [locationId]),
      pool.query(totalVehiclesQuery, [locationId])
    ]);

    res.json({
      success: true,
      data: {
        totalLocations: 1,
        availableSlots: parseInt(availableSlots.rows[0].count || 0),
        occupiedSlots: parseInt(occupiedSlots.rows[0].count || 0),
        activeParkings: parseInt(activeParkings.rows[0].count || 0),
        totalVehicles: parseInt(totalVehicles.rows[0].count || 0)
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard statistics' });
  }
});

/**
 * GET /api/dashboard/slots?locationId=
 * Get parking slots status
 */
router.get('/slots', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (!locationId) {
      return res.status(400).json({
        success: false,
        message: 'locationId is required'
      });
    }

    // Validate location access
    const validation = await validateLocationAccess(userId, locationId);
    if (!validation.valid) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied to this location' 
      });
    }

    const query = `
      SELECT 
        ps.Id,
        ps.SlotNumber,
        ps.FloorNo,
        ps.Status,
        ps.LocationId,
        pl.Name as LocationName
      FROM ParkingSlotMaster ps
      JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
      WHERE ps.LocationId = $1
      ORDER BY ps.FloorNo ASC, ps.SlotNumber ASC
    `;
    
    const result = await pool.query(query, [locationId]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch slots' });
  }
});

/**
 * GET /api/dashboard/transactions?locationId=
 * Get recent parking transactions
 */
router.get('/transactions', async (req, res) => {
  try {
    const { locationId, limit = 10 } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (!locationId) {
      return res.status(400).json({
        success: false,
        message: 'locationId is required'
      });
    }

    // Validate location access
    const validation = await validateLocationAccess(userId, locationId);
    if (!validation.valid) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied to this location' 
      });
    }

    const query = `
      SELECT 
        pt.Id,
        pt.CheckInTime,
        pt.CheckOutTime,
        pt.Status,
        v.VehicleNumber,
        v.CustomerName,
        u.FullName as DriverName,
        ps.SlotNumber,
        pl.Name as LocationName
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN UserMaster u ON pt.DriverId = u.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
      WHERE ps.LocationId = $1
      ORDER BY pt.CheckInTime DESC
      LIMIT $2
    `;
    
    const result = await pool.query(query, [locationId, parseInt(limit)]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' });
  }
});

/**
 * GET /api/dashboard/active-drivers?locationId=
 * Get active drivers for a location
 * Fetches drivers from UserMaster and UserLocationMapping
 * Filters by roleid = DRIVER (2), isactive = true, and locationId
 */
router.get('/active-drivers', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (!locationId) {
      return res.status(400).json({
        success: false,
        message: 'locationId is required'
      });
    }

    // Validate location access
    const validation = await validateLocationAccess(userId, locationId);
    if (!validation.valid) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied to this location' 
      });
    }

    // Query to get drivers mapped to the location
    // Join with active transactions to get assigned slots
    const query = `
      SELECT DISTINCT
        u.Id as driverId,
        u.FullName as driverName,
        u.PhoneNumber as driverPhone,
        u.IsActive as isActive,
        pt.Id as transactionId,
        ps.SlotNumber as slotNumber,
        pt.CheckInTime as checkInTime
      FROM UserMaster u
      JOIN RoleMaster r ON u.RoleId = r.Id
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      LEFT JOIN ParkingTransaction pt ON pt.DriverId = u.Id AND pt.Status = 'ACTIVE'
      LEFT JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE r.Name = 'DRIVER'
        AND u.IsActive = true
        AND ulm.LocationId = $1
        AND (ps.LocationId = $1 OR ps.LocationId IS NULL)
      ORDER BY u.FullName ASC
    `;
    
    const result = await pool.query(query, [locationId]);
    
    // Map results to handle column name variations
    const drivers = result.rows.map(row => ({
      driverId: row.driverid !== undefined ? row.driverid : (row.DriverId !== undefined ? row.DriverId : row.driverId),
      driverName: row.drivername !== undefined ? row.drivername : (row.DriverName !== undefined ? row.DriverName : row.drivername),
      driverPhone: row.driverphone !== undefined ? row.driverphone : (row.DriverPhone !== undefined ? row.DriverPhone : row.driverphone),
      isActive: row.isactive !== undefined ? row.isactive : (row.IsActive !== undefined ? row.IsActive : row.isactive),
      slotNumber: row.slotnumber !== undefined ? row.slotnumber : (row.SlotNumber !== undefined ? row.SlotNumber : null),
      checkInTime: row.checkintime !== undefined ? row.checkintime : (row.CheckInTime !== undefined ? row.CheckInTime : null),
      status: row.slotnumber ? 'Active' : 'Available'
    }));

    res.json({
      success: true,
      data: drivers
    });
  } catch (error) {
    console.error('Get active drivers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch active drivers' });
  }
});

module.exports = router;
