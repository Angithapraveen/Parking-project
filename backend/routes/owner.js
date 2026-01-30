/**
 * Owner Routes
 * Handles owner-specific endpoints
 * Owner has full access ONLY to locations they own
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { validateLocationAccess } = require('../utils/locationValidator');

// All routes require authentication
router.use(authenticateToken);

// Middleware to ensure user is OWNER
router.use((req, res, next) => {
  const roleName = (req.user.RoleName || req.user.rolename || '').toUpperCase();
  if (roleName !== 'OWNER') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied – Owner only' 
    });
  }
  next();
});

/**
 * GET /api/owner/dashboard/stats
 * Get owner dashboard statistics
 */
router.get('/dashboard/stats', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    // Get owner's locations
    const validation = await validateLocationAccess(userId, null);
    if (!validation.valid || validation.userLocationIds.length === 0) {
      return res.json({
        success: true,
        data: {
          totalLocations: 0,
          totalAdmins: 0,
          totalDrivers: 0
        }
      });
    }

    // Get ADMIN and DRIVER role IDs
    const adminRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'ADMIN'");
    const driverRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'");
    const adminRoleId = adminRoleResult.rows[0]?.Id || adminRoleResult.rows[0]?.id || 1;
    const driverRoleId = driverRoleResult.rows[0]?.Id || driverRoleResult.rows[0]?.id || 2;

    // Count admins under owner's locations
    const adminsQuery = `
      SELECT COUNT(DISTINCT u.Id) as count
      FROM UserMaster u
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      WHERE u.RoleId = $1
        AND u.IsActive = true
        AND ulm.LocationId = ANY($2::int[])
    `;
    const adminsResult = await pool.query(adminsQuery, [adminRoleId, validation.userLocationIds]);

    // Count drivers under owner's locations
    const driversQuery = `
      SELECT COUNT(DISTINCT u.Id) as count
      FROM UserMaster u
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      WHERE u.RoleId = $1
        AND u.IsActive = true
        AND ulm.LocationId = ANY($2::int[])
    `;
    const driversResult = await pool.query(driversQuery, [driverRoleId, validation.userLocationIds]);

    res.json({
      success: true,
      data: {
        totalLocations: validation.userLocationIds.length,
        totalAdmins: parseInt(adminsResult.rows[0]?.count || adminsResult.rows[0]?.Count || 0, 10),
        totalDrivers: parseInt(driversResult.rows[0]?.count || driversResult.rows[0]?.Count || 0, 10)
      }
    });
  } catch (error) {
    console.error('Get owner dashboard stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch dashboard statistics' 
    });
  }
});

/**
 * GET /api/owner/dashboard/activity-summary
 * Get today's activity summary (check-ins, check-outs, return requests)
 * DEPRECATED: Use /dashboard/activity instead
 */
router.get('/dashboard/activity-summary', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    // Get owner's locations
    const validation = await validateLocationAccess(userId, null);
    if (!validation.valid || validation.userLocationIds.length === 0) {
      return res.json({
        success: true,
        data: {
          checkInsToday: 0,
          checkOutsToday: 0,
          returnRequestsToday: 0
        }
      });
    }

    // Count check-ins today (CheckInTime is today)
    const checkInsQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE ps.LocationId = ANY($1::int[])
        AND DATE(pt.CheckInTime) = CURRENT_DATE
    `;
    const checkInsResult = await pool.query(checkInsQuery, [validation.userLocationIds]);

    // Count check-outs today (CheckOutTime is today)
    const checkOutsQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE ps.LocationId = ANY($1::int[])
        AND pt.Status = 'COMPLETED'
        AND DATE(pt.CheckOutTime) = CURRENT_DATE
    `;
    const checkOutsResult = await pool.query(checkOutsQuery, [validation.userLocationIds]);

    // Count return requests today (ReturnRequestedAt is today)
    const returnRequestsQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE ps.LocationId = ANY($1::int[])
        AND pt.ReturnRequested = true
        AND DATE(pt.ReturnRequestedAt) = CURRENT_DATE
    `;
    const returnRequestsResult = await pool.query(returnRequestsQuery, [validation.userLocationIds]);

    res.json({
      success: true,
      data: {
        checkInsToday: parseInt(checkInsResult.rows[0]?.count || checkInsResult.rows[0]?.Count || 0, 10),
        checkOutsToday: parseInt(checkOutsResult.rows[0]?.count || checkOutsResult.rows[0]?.Count || 0, 10),
        returnRequestsToday: parseInt(returnRequestsResult.rows[0]?.count || returnRequestsResult.rows[0]?.Count || 0, 10)
      }
    });
  } catch (error) {
    console.error('Get owner activity summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch activity summary' 
    });
  }
});

/**
 * GET /api/owner/dashboard/activity
 * Get activity data with location and date filtering
 * Query params: locationId (optional), dateFilter (TODAY | YESTERDAY | LAST_7_DAYS)
 */
router.get('/dashboard/activity', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const { locationId, dateFilter = 'TODAY' } = req.query;
    
    // Get owner's locations
    const validation = await validateLocationAccess(userId, locationId ? parseInt(locationId, 10) : null);
    if (!validation.valid || validation.userLocationIds.length === 0) {
      return res.json({
        success: true,
        data: []
      });
    }

    // Build date conditions based on filter
    let checkInDateCondition = '';
    let checkOutDateCondition = '';
    let returnRequestDateCondition = '';

    switch (dateFilter.toUpperCase()) {
      case 'YESTERDAY':
        checkInDateCondition = "DATE(pt.CheckInTime) = CURRENT_DATE - INTERVAL '1 day'";
        checkOutDateCondition = "DATE(pt.CheckOutTime) = CURRENT_DATE - INTERVAL '1 day'";
        returnRequestDateCondition = "DATE(pt.ReturnRequestedAt) = CURRENT_DATE - INTERVAL '1 day'";
        break;
      case 'LAST_7_DAYS':
        checkInDateCondition = "DATE(pt.CheckInTime) >= CURRENT_DATE - INTERVAL '7 days'";
        checkOutDateCondition = "DATE(pt.CheckOutTime) >= CURRENT_DATE - INTERVAL '7 days'";
        returnRequestDateCondition = "DATE(pt.ReturnRequestedAt) >= CURRENT_DATE - INTERVAL '7 days'";
        break;
      case 'TODAY':
      default:
        checkInDateCondition = "DATE(pt.CheckInTime) = CURRENT_DATE";
        checkOutDateCondition = "DATE(pt.CheckOutTime) = CURRENT_DATE";
        returnRequestDateCondition = "DATE(pt.ReturnRequestedAt) = CURRENT_DATE";
        break;
    }

    // Get all locations first
    const locationsQuery = `
      SELECT Id, Name
      FROM ParkingLocationMaster
      WHERE Id = ANY($1::int[])
      ORDER BY Name ASC
    `;
    const locationsResult = await pool.query(locationsQuery, [validation.userLocationIds]);

    // Get activity per location
    const activities = await Promise.all(locationsResult.rows.map(async (loc) => {
      const locId = loc.Id || loc.id;

      // Count check-ins
      const checkInsQuery = `
        SELECT COUNT(*) as count
        FROM ParkingTransaction pt
        JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
        WHERE ps.LocationId = $1 AND ${checkInDateCondition}
      `;
      const checkInsResult = await pool.query(checkInsQuery, [locId]);

      // Count check-outs
      const checkOutsQuery = `
        SELECT COUNT(*) as count
        FROM ParkingTransaction pt
        JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
        WHERE ps.LocationId = $1 
          AND pt.Status = 'COMPLETED' 
          AND ${checkOutDateCondition}
      `;
      const checkOutsResult = await pool.query(checkOutsQuery, [locId]);

      // Count return requests
      const returnRequestsQuery = `
        SELECT COUNT(*) as count
        FROM ParkingTransaction pt
        JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
        WHERE ps.LocationId = $1 
          AND pt.ReturnRequested = true 
          AND ${returnRequestDateCondition}
      `;
      const returnRequestsResult = await pool.query(returnRequestsQuery, [locId]);

      return {
        locationId: locId,
        locationName: loc.Name || loc.name,
        checkins: parseInt(checkInsResult.rows[0]?.count || checkInsResult.rows[0]?.Count || 0, 10),
        checkouts: parseInt(checkOutsResult.rows[0]?.count || checkOutsResult.rows[0]?.Count || 0, 10),
        returnRequests: parseInt(returnRequestsResult.rows[0]?.count || returnRequestsResult.rows[0]?.Count || 0, 10)
      };
    }));

    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    console.error('Get owner activity error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch activity data' 
    });
  }
});

/**
 * GET /api/owner/locations
 * Get all locations owned by the owner with metrics and health
 */
router.get('/locations', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    // Get owner's locations
    const validation = await validateLocationAccess(userId, null);
    if (!validation.valid || validation.userLocationIds.length === 0) {
      return res.json({
        success: true,
        data: []
      });
    }

    const placeholders = validation.userLocationIds.map((_, i) => `$${i + 1}`).join(', ');
    const query = `
      SELECT 
        pl.Id as id,
        pl.Name as name,
        pl.Address as address,
        pl.IsActive as isactive
      FROM ParkingLocationMaster pl
      WHERE pl.Id IN (${placeholders})
      ORDER BY pl.Name ASC
    `;

    const result = await pool.query(query, validation.userLocationIds);
    
    // Get metrics and health for each location
    const locations = await Promise.all(result.rows.map(async (row) => {
      const locationId = row.id !== undefined ? row.id : row.Id;
      
      // Get slot metrics
      const slotsQuery = `
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN Status = 'AVAILABLE' THEN 1 END) as available,
          COUNT(CASE WHEN Status = 'OCCUPIED' THEN 1 END) as occupied,
          COUNT(CASE WHEN Status = 'MAINTENANCE' THEN 1 END) as maintenance
        FROM ParkingSlotMaster
        WHERE LocationId = $1
      `;
      const slotsResult = await pool.query(slotsQuery, [locationId]);
      const slots = slotsResult.rows[0];

      // Get active transactions
      const activeTxQuery = `
        SELECT COUNT(*) as count
        FROM ParkingTransaction pt
        JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
        WHERE ps.LocationId = $1 AND pt.Status = 'ACTIVE'
      `;
      const activeTxResult = await pool.query(activeTxQuery, [locationId]);

      // Get staff counts
      const adminRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'ADMIN'");
      const driverRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'");
      const adminRoleId = adminRoleResult.rows[0]?.Id || adminRoleResult.rows[0]?.id || 1;
      const driverRoleId = driverRoleResult.rows[0]?.Id || driverRoleResult.rows[0]?.id || 2;

      const staffQuery = `
        SELECT 
          COUNT(CASE WHEN u.RoleId = $1 THEN 1 END) as admins,
          COUNT(CASE WHEN u.RoleId = $2 THEN 1 END) as drivers
        FROM UserMaster u
        JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
        WHERE ulm.LocationId = $3 AND u.IsActive = true
      `;
      const staffResult = await pool.query(staffQuery, [adminRoleId, driverRoleId, locationId]);

      // Calculate health status
      const total = parseInt(slots.total || slots.Total || 0, 10);
      const available = parseInt(slots.available || slots.Available || 0, 10);
      const occupied = parseInt(slots.occupied || slots.Occupied || 0, 10);
      
      let health = 'green'; // Default: slots available
      if (total > 0) {
        const occupancyRate = occupied / total;
        if (occupancyRate >= 0.9) {
          health = 'red'; // Fully occupied (>90%)
        } else if (occupancyRate >= 0.7) {
          health = 'yellow'; // Almost full (70-90%)
        }
      }

      return {
        id: locationId,
        name: row.name !== undefined ? row.name : row.Name,
        address: row.address !== undefined ? row.address : row.Address,
        isactive: row.isactive !== undefined ? row.isactive : row.IsActive,
        metrics: {
          totalSlots: total,
          availableSlots: available,
          occupiedSlots: occupied,
          maintenanceSlots: parseInt(slots.maintenance || slots.Maintenance || 0, 10),
          activeTransactions: parseInt(activeTxResult.rows[0]?.count || activeTxResult.rows[0]?.Count || 0, 10)
        },
        health: health,
        staff: {
          admins: parseInt(staffResult.rows[0]?.admins || staffResult.rows[0]?.Admins || 0, 10),
          drivers: parseInt(staffResult.rows[0]?.drivers || staffResult.rows[0]?.Drivers || 0, 10)
        }
      };
    }));

    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get owner locations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch locations' 
    });
  }
});

/**
 * GET /api/owner/locations/:locationId/slots
 * Get slots for a specific location (must be owned by owner)
 */
router.get('/locations/:locationId/slots', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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
        ps.LocationId
      FROM ParkingSlotMaster ps
      WHERE ps.LocationId = $1
      ORDER BY ps.FloorNo ASC, ps.SlotNumber ASC
    `;
    
    const result = await pool.query(query, [locationId]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get location slots error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch slots' });
  }
});

/**
 * GET /api/owner/locations/:locationId/admins
 * Get admins for a specific location (must be owned by owner)
 */
router.get('/locations/:locationId/admins', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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

    // Get ADMIN role ID
    const adminRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'ADMIN'");
    const adminRoleId = adminRoleResult.rows[0]?.Id || adminRoleResult.rows[0]?.id || 1;

    const query = `
      SELECT DISTINCT
        u.Id as id,
        u.FullName as fullname,
        u.Email as email,
        u.PhoneNumber as phonenumber,
        u.IsActive as isactive
      FROM UserMaster u
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      WHERE u.RoleId = $1
        AND ulm.LocationId = $2
      ORDER BY u.FullName ASC
    `;
    
    const result = await pool.query(query, [adminRoleId, locationId]);
    
    const admins = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : row.Id,
      fullname: row.fullname !== undefined ? row.fullname : row.FullName,
      email: row.email !== undefined ? row.email : row.Email,
      phonenumber: row.phonenumber !== undefined ? row.phonenumber : row.PhoneNumber,
      isactive: row.isactive !== undefined ? row.isactive : row.IsActive
    }));

    res.json({ success: true, data: admins });
  } catch (error) {
    console.error('Get location admins error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch admins' });
  }
});

/**
 * GET /api/owner/locations/:locationId/drivers
 * Get drivers for a specific location (must be owned by owner)
 */
router.get('/locations/:locationId/drivers', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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

    // Get DRIVER role ID
    const driverRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'");
    const driverRoleId = driverRoleResult.rows[0]?.Id || driverRoleResult.rows[0]?.id || 2;

    const query = `
      SELECT DISTINCT
        u.Id as id,
        u.FullName as fullname,
        u.Email as email,
        u.PhoneNumber as phonenumber,
        u.IsActive as isactive
      FROM UserMaster u
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      WHERE u.RoleId = $1
        AND ulm.LocationId = $2
      ORDER BY u.FullName ASC
    `;
    
    const result = await pool.query(query, [driverRoleId, locationId]);
    
    const drivers = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : row.Id,
      fullname: row.fullname !== undefined ? row.fullname : row.FullName,
      email: row.email !== undefined ? row.email : row.Email,
      phonenumber: row.phonenumber !== undefined ? row.phonenumber : row.PhoneNumber,
      isactive: row.isactive !== undefined ? row.isactive : row.IsActive
    }));

    res.json({ success: true, data: drivers });
  } catch (error) {
    console.error('Get location drivers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch drivers' });
  }
});

/**
 * GET /api/owner/locations/:locationId/metrics
 * Get performance metrics for a specific location
 */
router.get('/locations/:locationId/metrics', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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

    // Get slot metrics
    const slotsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN Status = 'AVAILABLE' THEN 1 END) as available,
        COUNT(CASE WHEN Status = 'OCCUPIED' THEN 1 END) as occupied,
        COUNT(CASE WHEN Status = 'MAINTENANCE' THEN 1 END) as maintenance
      FROM ParkingSlotMaster
      WHERE LocationId = $1
    `;
    const slotsResult = await pool.query(slotsQuery, [locationId]);

    // Get active transactions
    const activeTxQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE ps.LocationId = $1 AND pt.Status = 'ACTIVE'
    `;
    const activeTxResult = await pool.query(activeTxQuery, [locationId]);

    const slots = slotsResult.rows[0];

    res.json({
      success: true,
      data: {
        totalSlots: parseInt(slots.total || slots.Total || 0, 10),
        availableSlots: parseInt(slots.available || slots.Available || 0, 10),
        occupiedSlots: parseInt(slots.occupied || slots.Occupied || 0, 10),
        maintenanceSlots: parseInt(slots.maintenance || slots.Maintenance || 0, 10),
        activeTransactions: parseInt(activeTxResult.rows[0]?.count || activeTxResult.rows[0]?.Count || 0, 10)
      }
    });
  } catch (error) {
    console.error('Get location metrics error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch location metrics' });
  }
});

/**
 * GET /api/owner/locations/:locationId/health
 * Get health status for a specific location
 */
router.get('/locations/:locationId/health', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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

    // Get slot counts
    const slotsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN Status = 'OCCUPIED' THEN 1 END) as occupied
      FROM ParkingSlotMaster
      WHERE LocationId = $1
    `;
    const slotsResult = await pool.query(slotsQuery, [locationId]);

    const total = parseInt(slotsResult.rows[0]?.total || slotsResult.rows[0]?.Total || 0, 10);
    const occupied = parseInt(slotsResult.rows[0]?.occupied || slotsResult.rows[0]?.Occupied || 0, 10);
    
    let health = 'green';
    let healthLabel = 'Available';
    if (total > 0) {
      const occupancyRate = occupied / total;
      if (occupancyRate >= 0.9) {
        health = 'red';
        healthLabel = 'Fully Occupied';
      } else if (occupancyRate >= 0.7) {
        health = 'yellow';
        healthLabel = 'Almost Full';
      }
    }

    res.json({
      success: true,
      data: {
        health: health,
        healthLabel: healthLabel,
        occupancyRate: total > 0 ? (occupied / total * 100).toFixed(1) : 0,
        totalSlots: total,
        occupiedSlots: occupied,
        availableSlots: total - occupied
      }
    });
  } catch (error) {
    console.error('Get location health error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch location health' });
  }
});

/**
 * GET /api/owner/locations/:locationId/staff
 * Get staff distribution for a specific location
 */
router.get('/locations/:locationId/staff', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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

    // Get ADMIN and DRIVER role IDs
    const adminRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'ADMIN'");
    const driverRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'");
    const adminRoleId = adminRoleResult.rows[0]?.Id || adminRoleResult.rows[0]?.id || 1;
    const driverRoleId = driverRoleResult.rows[0]?.Id || driverRoleResult.rows[0]?.id || 2;

    const staffQuery = `
      SELECT 
        COUNT(CASE WHEN u.RoleId = $1 THEN 1 END) as admins,
        COUNT(CASE WHEN u.RoleId = $2 THEN 1 END) as drivers
      FROM UserMaster u
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      WHERE ulm.LocationId = $3 AND u.IsActive = true
    `;
    const staffResult = await pool.query(staffQuery, [adminRoleId, driverRoleId, locationId]);

    res.json({
      success: true,
      data: {
        admins: parseInt(staffResult.rows[0]?.admins || staffResult.rows[0]?.Admins || 0, 10),
        drivers: parseInt(staffResult.rows[0]?.drivers || staffResult.rows[0]?.Drivers || 0, 10)
      }
    });
  } catch (error) {
    console.error('Get location staff error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch location staff' });
  }
});

/**
 * GET /api/owner/locations/:locationId/slot-summary
 * Get slot summary for a specific location
 */
router.get('/locations/:locationId/slot-summary', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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

    const slotsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN Status = 'OCCUPIED' THEN 1 END) as occupied,
        COUNT(CASE WHEN Status = 'AVAILABLE' THEN 1 END) as available
      FROM ParkingSlotMaster
      WHERE LocationId = $1
    `;
    const slotsResult = await pool.query(slotsQuery, [locationId]);
    const slots = slotsResult.rows[0];

    res.json({
      success: true,
      data: {
        totalSlots: parseInt(slots.total || slots.Total || 0, 10),
        occupiedSlots: parseInt(slots.occupied || slots.Occupied || 0, 10),
        availableSlots: parseInt(slots.available || slots.Available || 0, 10)
      }
    });
  } catch (error) {
    console.error('Get location slot summary error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch slot summary' });
  }
});

/**
 * GET /api/owner/locations/:locationId/summary
 * Get summary statistics for a specific location (must be owned by owner)
 */
router.get('/locations/:locationId/summary', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    const locationId = parseInt(req.params.locationId, 10);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid location ID'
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

    // Get location info
    const locationQuery = `
      SELECT 
        pl.Id as id,
        pl.Name as name,
        pl.Address as address,
        pl.IsActive as isactive
      FROM ParkingLocationMaster pl
      WHERE pl.Id = $1
    `;
    const locationResult = await pool.query(locationQuery, [locationId]);
    
    if (locationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Location not found'
      });
    }

    const location = locationResult.rows[0];

    // Count slots by status
    const slotsQuery = `
      SELECT 
        Status,
        COUNT(*) as count
      FROM ParkingSlotMaster
      WHERE LocationId = $1
      GROUP BY Status
    `;
    const slotsResult = await pool.query(slotsQuery, [locationId]);

    // Count active transactions
    const activeTxQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE ps.LocationId = $1 AND pt.Status = 'ACTIVE'
    `;
    const activeTxResult = await pool.query(activeTxQuery, [locationId]);

    // Count return requested transactions
    const returnRequestedQuery = `
      SELECT COUNT(*) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE ps.LocationId = $1 
        AND pt.ReturnRequested = true
        AND pt.Status = 'ACTIVE'
    `;
    const returnRequestedResult = await pool.query(returnRequestedQuery, [locationId]);

    // Count admins
    const adminRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'ADMIN'");
    const adminRoleId = adminRoleResult.rows[0]?.Id || adminRoleResult.rows[0]?.id || 1;
    const adminsQuery = `
      SELECT COUNT(DISTINCT u.Id) as count
      FROM UserMaster u
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      WHERE u.RoleId = $1 AND ulm.LocationId = $2
    `;
    const adminsResult = await pool.query(adminsQuery, [adminRoleId, locationId]);

    // Count drivers
    const driverRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'");
    const driverRoleId = driverRoleResult.rows[0]?.Id || driverRoleResult.rows[0]?.id || 2;
    const driversQuery = `
      SELECT COUNT(DISTINCT u.Id) as count
      FROM UserMaster u
      JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
      WHERE u.RoleId = $1 AND ulm.LocationId = $2
    `;
    const driversResult = await pool.query(driversQuery, [driverRoleId, locationId]);

    const slotsByStatus = {};
    slotsResult.rows.forEach(row => {
      const status = row.Status || row.status;
      const count = parseInt(row.count || row.Count || 0, 10);
      slotsByStatus[status] = count;
    });

    res.json({
      success: true,
      data: {
        location: {
          id: location.id !== undefined ? location.id : location.Id,
          name: location.name !== undefined ? location.name : location.Name,
          address: location.address !== undefined ? location.address : location.Address,
          isactive: location.isactive !== undefined ? location.isactive : location.IsActive
        },
        slots: {
          total: Object.values(slotsByStatus).reduce((a, b) => a + b, 0),
          available: slotsByStatus['AVAILABLE'] || 0,
          occupied: slotsByStatus['OCCUPIED'] || 0,
          maintenance: slotsByStatus['MAINTENANCE'] || 0
        },
        activeParkings: parseInt(activeTxResult.rows[0]?.count || activeTxResult.rows[0]?.Count || 0, 10),
        returnRequestedCount: parseInt(returnRequestedResult.rows[0]?.count || returnRequestedResult.rows[0]?.Count || 0, 10),
        totalAdmins: parseInt(adminsResult.rows[0]?.count || adminsResult.rows[0]?.Count || 0, 10),
        totalDrivers: parseInt(driversResult.rows[0]?.count || driversResult.rows[0]?.Count || 0, 10)
      }
    });
  } catch (error) {
    console.error('Get location summary error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch location summary' });
  }
});

module.exports = router;
