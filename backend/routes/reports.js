/**
 * Reports Routes
 * Handles parking reports and analytics
 * 
 * Database Tables:
 * - ParkingTransaction (id, vehicleid, driverid, slotid, checkintime, checkouttime, status, returnrequested)
 * - VehicleMaster (id, vehiclenumber, vehicletype)
 * - ParkingSlotMaster (id, slotnumber, floorNo, locationid)
 * - ParkingLocationMaster (id, name)
 * - UserMaster (id, fullname)
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { validateLocationAccess } = require('../utils/locationValidator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/reports/summary
 * Get report summary statistics
 */
router.get('/summary', async (req, res) => {
  try {
    const { locationId, fromDate, toDate, vehicleType, status } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    // Build WHERE clause
    let whereClause = '';
    const params = [];
    let paramIndex = 1;

    // Location filter
    if (locationId) {
      const validation = await validateLocationAccess(userId, locationId);
      if (!validation.valid) {
        return res.status(403).json({ 
          success: false, 
          message: 'Access denied to this location' 
        });
      }
      whereClause += ` AND ps.LocationId = $${paramIndex++}`;
      params.push(parseInt(locationId, 10));
    } else {
      // Filter by user's assigned locations
      const validation = await validateLocationAccess(userId, null);
      if (validation.userLocationIds.length > 0) {
        const placeholders = validation.userLocationIds.map((_, index) => `$${paramIndex + index}`).join(', ');
        whereClause += ` AND ps.LocationId IN (${placeholders})`;
        params.push(...validation.userLocationIds);
        paramIndex += validation.userLocationIds.length;
      } else {
        whereClause += ` AND 1=0`; // No access
      }
    }

    // Date range filter
    if (fromDate) {
      whereClause += ` AND pt.CheckInTime >= $${paramIndex++}`;
      params.push(fromDate);
    }
    if (toDate) {
      whereClause += ` AND pt.CheckInTime <= $${paramIndex++}`;
      params.push(toDate + ' 23:59:59');
    }

    // Vehicle type filter
    if (vehicleType && (vehicleType === 'CAR' || vehicleType === 'BIKE')) {
      whereClause += ` AND v.VehicleType = $${paramIndex++}`;
      params.push(vehicleType);
    }

    // Status filter
    if (status && (status === 'ACTIVE' || status === 'COMPLETED')) {
      whereClause += ` AND pt.Status = $${paramIndex++}`;
      params.push(status);
    }

    // Total parkings
    const totalQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE 1=1 ${whereClause}
    `;
    const totalResult = await pool.query(totalQuery, params);
    const totalCount = parseInt(totalResult.rows[0].count || 0, 10);

    // Active parkings
    const activeQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE pt.Status = 'ACTIVE' ${whereClause}
    `;
    const activeResult = await pool.query(activeQuery, params);
    const activeCount = parseInt(activeResult.rows[0].count || 0, 10);

    // Completed parkings
    const completedQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE pt.Status = 'COMPLETED' ${whereClause}
    `;
    const completedResult = await pool.query(completedQuery, params);
    const completedCount = parseInt(completedResult.rows[0].count || 0, 10);

    // Return requests
    const returnRequestQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE pt.ReturnRequested = true AND pt.Status = 'ACTIVE' ${whereClause}
    `;
    const returnRequestResult = await pool.query(returnRequestQuery, params);
    const returnRequestCount = parseInt(returnRequestResult.rows[0].count || 0, 10);

    // Average duration (completed only)
    const avgDurationQuery = `
      SELECT AVG(EXTRACT(EPOCH FROM (pt.CheckOutTime - pt.CheckInTime)) / 60) as avgminutes
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE pt.Status = 'COMPLETED' AND pt.CheckOutTime IS NOT NULL ${whereClause}
    `;
    const avgDurationResult = await pool.query(avgDurationQuery, params);
    const avgMinutes = parseFloat(avgDurationResult.rows[0].avgminutes || 0);
    const avgHours = Math.floor(avgMinutes / 60);
    const avgMins = Math.round(avgMinutes % 60);
    const avgDuration = avgMinutes > 0 ? `${avgHours}h ${avgMins}m` : '0h 0m';

    res.json({
      success: true,
      data: {
        totalCount,
        activeCount,
        completedCount,
        returnRequestCount,
        avgDuration
      }
    });
  } catch (error) {
    console.error('Get reports summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch report summary' 
    });
  }
});

/**
 * GET /api/reports/charts
 * Get chart data for visualizations
 */
router.get('/charts', async (req, res) => {
  try {
    const { locationId, fromDate, toDate, vehicleType, status } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    // Build WHERE clause (same as summary)
    let whereClause = '';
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
      whereClause += ` AND ps.LocationId = $${paramIndex++}`;
      params.push(parseInt(locationId, 10));
    } else {
      const validation = await validateLocationAccess(userId, null);
      if (validation.userLocationIds.length > 0) {
        const placeholders = validation.userLocationIds.map((_, index) => `$${paramIndex + index}`).join(', ');
        whereClause += ` AND ps.LocationId IN (${placeholders})`;
        params.push(...validation.userLocationIds);
        paramIndex += validation.userLocationIds.length;
      } else {
        whereClause += ` AND 1=0`;
      }
    }

    if (fromDate) {
      whereClause += ` AND pt.CheckInTime >= $${paramIndex++}`;
      params.push(fromDate);
    }
    if (toDate) {
      whereClause += ` AND pt.CheckInTime <= $${paramIndex++}`;
      params.push(toDate + ' 23:59:59');
    }

    if (vehicleType && (vehicleType === 'CAR' || vehicleType === 'BIKE')) {
      whereClause += ` AND v.VehicleType = $${paramIndex++}`;
      params.push(vehicleType);
    }

    if (status && (status === 'ACTIVE' || status === 'COMPLETED')) {
      whereClause += ` AND pt.Status = $${paramIndex++}`;
      params.push(status);
    }

    // 1. Date-wise parking count
    const dateWiseQuery = `
      SELECT 
        DATE(pt.CheckInTime) as date,
        COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE 1=1 ${whereClause}
      GROUP BY DATE(pt.CheckInTime)
      ORDER BY DATE(pt.CheckInTime) ASC
    `;
    const dateWiseResult = await pool.query(dateWiseQuery, params);
    const dateWiseParkingCount = dateWiseResult.rows.map(row => ({
      date: row.date !== undefined ? row.date : row.Date,
      count: parseInt(row.count || 0, 10)
    }));

    // 2. Floor-wise utilization
    const floorWiseQuery = `
      SELECT 
        ps.FloorNo as floorno,
        COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE 1=1 ${whereClause}
      GROUP BY ps.FloorNo
      ORDER BY ps.FloorNo ASC
    `;
    const floorWiseResult = await pool.query(floorWiseQuery, params);
    const floorWiseUtilization = floorWiseResult.rows.map(row => {
      const floorNo = row.floorno !== undefined ? row.floorno : (row.FloorNo || 0);
      let floorLabel = 'Unknown';
      if (floorNo === 0) floorLabel = 'Ground Floor';
      else if (floorNo > 0) floorLabel = `${floorNo}${getOrdinal(floorNo)} Floor`;
      else floorLabel = `Basement ${Math.abs(floorNo)}`;
      
      return {
        floor: floorLabel,
        count: parseInt(row.count || 0, 10)
      };
    });

    // 3. Vehicle type distribution
    const vehicleTypeQuery = `
      SELECT 
        COALESCE(v.VehicleType, 'UNKNOWN') as vehicletype,
        COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE 1=1 ${whereClause}
      GROUP BY v.VehicleType
    `;
    const vehicleTypeResult = await pool.query(vehicleTypeQuery, params);
    const vehicleTypeDistribution = vehicleTypeResult.rows.map(row => ({
      type: row.vehicletype !== undefined ? row.vehicletype : (row.VehicleType || 'UNKNOWN'),
      count: parseInt(row.count || 0, 10)
    }));

    // 4. Location-wise parking count
    const locationWiseQuery = `
      SELECT 
        pl.Name as locationname,
        COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      JOIN ParkingLocationMaster pl ON pl.Id = ps.LocationId
      WHERE 1=1 ${whereClause}
      GROUP BY pl.Name
      ORDER BY COUNT(*) DESC
    `;
    const locationWiseResult = await pool.query(locationWiseQuery, params);
    const locationWiseCount = locationWiseResult.rows.map(row => ({
      location: row.locationname !== undefined ? row.locationname : row.LocationName,
      count: parseInt(row.count || 0, 10)
    }));

    res.json({
      success: true,
      data: {
        dateWiseParkingCount,
        floorWiseUtilization,
        vehicleTypeDistribution,
        locationWiseCount
      }
    });
  } catch (error) {
    console.error('Get reports charts error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch chart data' 
    });
  }
});

/**
 * Helper function for ordinal numbers
 */
function getOrdinal(n) {
  const absN = Math.abs(n);
  if (absN % 10 === 1 && absN % 100 !== 11) return 'st';
  if (absN % 10 === 2 && absN % 100 !== 12) return 'nd';
  if (absN % 10 === 3 && absN % 100 !== 13) return 'rd';
  return 'th';
}

/**
 * GET /api/reports/details
 * Get detailed report data for table
 */
router.get('/details', async (req, res) => {
  try {
    const { locationId, fromDate, toDate, vehicleType, status, floor } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    let query = `
      SELECT
        DATE(pt.CheckInTime) as date,
        v.VehicleNumber as vehiclenumber,
        v.VehicleType as vehicletype,
        ps.SlotNumber as slotnumber,
        ps.FloorNo as floorno,
        pl.Name as locationname,
        u.FullName as drivername,
        pt.CheckInTime as checkintime,
        pt.CheckOutTime as checkouttime,
        pt.Status as status,
        pt.ReturnRequested as returnrequested
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      JOIN ParkingLocationMaster pl ON pl.Id = ps.LocationId
      JOIN UserMaster u ON u.Id = pt.DriverId
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;

    // Location filter
    if (locationId) {
      const validation = await validateLocationAccess(userId, locationId);
      if (!validation.valid) {
        return res.status(403).json({ 
          success: false, 
          message: 'Access denied to this location' 
        });
      }
      query += ` AND ps.LocationId = $${paramIndex++}`;
      params.push(parseInt(locationId, 10));
    } else {
      const validation = await validateLocationAccess(userId, null);
      if (validation.userLocationIds.length > 0) {
        const placeholders = validation.userLocationIds.map((_, index) => `$${paramIndex + index}`).join(', ');
        query += ` AND ps.LocationId IN (${placeholders})`;
        params.push(...validation.userLocationIds);
        paramIndex += validation.userLocationIds.length;
      } else {
        query += ` AND 1=0`;
      }
    }

    // Date range
    if (fromDate) {
      query += ` AND pt.CheckInTime >= $${paramIndex++}`;
      params.push(fromDate);
    }
    if (toDate) {
      query += ` AND pt.CheckInTime <= $${paramIndex++}`;
      params.push(toDate + ' 23:59:59');
    }

    // Vehicle type
    if (vehicleType && (vehicleType === 'CAR' || vehicleType === 'BIKE')) {
      query += ` AND v.VehicleType = $${paramIndex++}`;
      params.push(vehicleType);
    }

    // Status
    if (status && (status === 'ACTIVE' || status === 'COMPLETED')) {
      query += ` AND pt.Status = $${paramIndex++}`;
      params.push(status);
    }

    // Floor filter
    if (floor !== undefined && floor !== '' && floor !== 'All') {
      let floorNo = null;
      if (floor === 'Ground') {
        floorNo = 0;
        query += ` AND ps.FloorNo = $${paramIndex++}`;
        params.push(floorNo);
      } else if (floor === 'Basement') {
        // All basement floors (negative numbers)
        query += ` AND ps.FloorNo < 0`;
      } else if (floor.match(/^\d+(st|nd|rd|th)$/i)) {
        // Extract number from "1st", "2nd", "3rd", "4th", "5th"
        floorNo = parseInt(floor, 10);
        if (!isNaN(floorNo)) {
          query += ` AND ps.FloorNo = $${paramIndex++}`;
          params.push(floorNo);
        }
      }
    }

    query += ` ORDER BY pt.CheckInTime DESC LIMIT 1000`;

    const result = await pool.query(query, params);
    
    // Map results and calculate duration
    const details = result.rows.map(row => {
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

      const floorNo = row.floorno !== undefined ? row.floorno : (row.FloorNo || 0);
      let floorLabel = 'Unknown';
      if (floorNo === 0) floorLabel = 'Ground Floor';
      else if (floorNo > 0) floorLabel = `${floorNo}${getOrdinal(floorNo)} Floor`;
      else floorLabel = `Basement ${Math.abs(floorNo)}`;

      return {
        date: row.date !== undefined ? row.date : row.Date,
        vehiclenumber: row.vehiclenumber !== undefined ? row.vehiclenumber : row.VehicleNumber,
        vehicletype: row.vehicletype !== undefined ? row.vehicletype : row.VehicleType,
        slotnumber: row.slotnumber !== undefined ? row.slotnumber : row.SlotNumber,
        floor: floorLabel,
        floorno: floorNo,
        locationname: row.locationname !== undefined ? row.locationname : row.LocationName,
        drivername: row.drivername !== undefined ? row.drivername : row.DriverName,
        checkintime: row.checkintime !== undefined ? row.checkintime : row.CheckInTime,
        checkouttime: row.checkouttime !== undefined ? row.checkouttime : row.CheckOutTime,
        status: row.status !== undefined ? row.status : row.Status,
        returnrequested: row.returnrequested !== undefined ? row.returnrequested : (row.ReturnRequested || false),
        duration
      };
    });

    res.json({
      success: true,
      data: details
    });
  } catch (error) {
    console.error('Get reports details error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch report details' 
    });
  }
});

module.exports = router;
