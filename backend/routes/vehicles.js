/**
 * Vehicle Routes
 * Handles CRUD operations for vehicles
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { validateLocationAccess } = require('../utils/locationValidator');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/vehicles
 * Get all vehicles with parking status (with optional filters)
 */
router.get('/', async (req, res) => {
  try {
    const { vehicleType, locationId, status, search } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    let query = `
      SELECT
        v.Id as id,
        v.VehicleNumber as vehiclenumber,
        v.VehicleType as vehicletype,
        v.Brand as brand,
        v.Model as model,
        v.Color as color,
        v.CustomerName as customername,
        v.CustomerPhone as customerphone,
        v.CreatedAt as createdat,
        pt.Status as parkingstatus,
        ps.SlotNumber as slotnumber,
        pl.Name as locationname,
        pt.CheckInTime as lastparkedtime
      FROM VehicleMaster v
      LEFT JOIN ParkingTransaction pt
        ON pt.VehicleId = v.Id AND pt.Status = 'ACTIVE'
      LEFT JOIN ParkingSlotMaster ps ON ps.Id = pt.SlotId
      LEFT JOIN ParkingLocationMaster pl ON pl.Id = ps.LocationId
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;

    // Filter by vehicle type
    if (vehicleType && (vehicleType === 'CAR' || vehicleType === 'BIKE')) {
      paramCount++;
      query += ` AND v.VehicleType = $${paramCount}`;
      params.push(vehicleType);
    }

    // Filter by location (if specified)
    if (locationId) {
      const validation = await validateLocationAccess(userId, locationId);
      if (!validation.valid) {
        return res.status(403).json({ 
          success: false, 
          message: 'Access denied to this location' 
        });
      }
      paramCount++;
      // When location is selected, show only vehicles parked at that location
      query += ` AND ps.LocationId = $${paramCount}`;
      params.push(parseInt(locationId, 10));
    } else {
      // If no location specified, show all vehicles (parked at assigned locations + non-parked)
      const validation = await validateLocationAccess(userId, null);
      if (validation.userLocationIds.length > 0) {
        const placeholders = validation.userLocationIds.map((_, index) => `$${paramCount + index + 1}`).join(', ');
        query += ` AND (pt.Id IS NULL OR ps.LocationId IN (${placeholders}))`;
        params.push(...validation.userLocationIds);
        paramCount += validation.userLocationIds.length;
      } else {
        // User has no locations, only show non-parked vehicles
        query += ` AND pt.Id IS NULL`;
      }
    }

    // Filter by parking status
    if (status === 'PARKED') {
      query += ` AND pt.Status = 'ACTIVE'`;
    } else if (status === 'NOT PARKED') {
      query += ` AND pt.Id IS NULL`;
    }

    // Search filter (vehicle number or customer name)
    if (search && search.trim()) {
      paramCount++;
      query += ` AND (
        LOWER(v.VehicleNumber) LIKE $${paramCount} OR
        LOWER(v.CustomerName) LIKE $${paramCount}
      )`;
      params.push(`%${search.trim().toLowerCase()}%`);
    }

    query += ' ORDER BY v.CreatedAt DESC LIMIT 1000';

    const result = await pool.query(query, params);
    
    // Map results
    const vehicles = result.rows.map(row => {
      const isParked = row.parkingstatus === 'ACTIVE';
      
      return {
        id: row.id !== undefined ? row.id : row.Id,
        vehiclenumber: row.vehiclenumber !== undefined ? row.vehiclenumber : row.VehicleNumber,
        vehicletype: row.vehicletype !== undefined ? row.vehicletype : row.VehicleType,
        brand: row.brand !== undefined ? row.brand : row.Brand,
        model: row.model !== undefined ? row.model : row.Model,
        color: row.color !== undefined ? row.color : row.Color,
        customername: row.customername !== undefined ? row.customername : row.CustomerName,
        customerphone: row.customerphone !== undefined ? row.customerphone : row.CustomerPhone,
        createdat: row.createdat !== undefined ? row.createdat : row.CreatedAt,
        parkingstatus: isParked ? 'PARKED' : 'NOT PARKED',
        slotnumber: isParked ? (row.slotnumber !== undefined ? row.slotnumber : row.SlotNumber) : null,
        locationname: isParked ? (row.locationname !== undefined ? row.locationname : row.LocationName) : null,
        lastparkedtime: isParked ? (row.lastparkedtime !== undefined ? row.lastparkedtime : row.CheckInTime) : null
      };
    });

    res.json({ success: true, data: vehicles });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch vehicles' });
  }
});

/**
 * GET /api/vehicles/summary
 * Get vehicle summary statistics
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

    // Build location filter for parked vehicles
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
      locationFilter = `AND ps.LocationId = $${paramIndex++}`;
      params.push(parseInt(locationId, 10));
    } else {
      const validation = await validateLocationAccess(userId, null);
      if (validation.userLocationIds.length > 0) {
        const placeholders = validation.userLocationIds.map((_, index) => `$${paramIndex + index}`).join(', ');
        locationFilter = `AND ps.LocationId IN (${placeholders})`;
        params.push(...validation.userLocationIds);
        paramIndex += validation.userLocationIds.length;
      } else {
        // User has no locations, return empty results
        locationFilter = `AND 1=0`;
      }
    }

    // Total vehicles
    const totalQuery = 'SELECT COUNT(*) as count FROM VehicleMaster';
    const totalResult = await pool.query(totalQuery);
    const totalVehicles = parseInt(totalResult.rows[0].count || 0, 10);

    // Currently parked vehicles
    const parkedQuery = `
      SELECT COUNT(DISTINCT pt.VehicleId) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE pt.Status = 'ACTIVE'
      ${locationFilter}
    `;
    const parkedResult = await pool.query(parkedQuery, params);
    const parkedCount = parseInt(parkedResult.rows[0].count || 0, 10);

    // Vehicles checked out today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const checkedOutQuery = `
      SELECT COUNT(DISTINCT pt.VehicleId) as count
      FROM ParkingTransaction pt
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      WHERE pt.Status = 'COMPLETED'
      AND pt.CheckOutTime >= $${paramIndex} AND pt.CheckOutTime <= $${paramIndex + 1}
      ${locationFilter}
    `;
    const checkedOutParams = [...params, todayStart, todayEnd];
    const checkedOutResult = await pool.query(checkedOutQuery, checkedOutParams);
    const checkedOutCount = parseInt(checkedOutResult.rows[0].count || 0, 10);

    res.json({
      success: true,
      data: {
        totalVehicles,
        parkedCount,
        checkedOutCount
      }
    });
  } catch (error) {
    console.error('Get vehicles summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch vehicle summary' 
    });
  }
});

/**
 * GET /api/vehicles/:id
 * Get vehicle by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM VehicleMaster WHERE Id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get vehicle error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch vehicle' });
  }
});

/**
 * POST /api/vehicles
 * Create new vehicle (ADMIN/OWNER only)
 */
router.post('/', authorizeRole('ADMIN', 'OWNER'), [
  body('vehicleNumber').notEmpty().trim().withMessage('Vehicle number is required'),
  body('customerPhone').notEmpty().trim().withMessage('Customer phone is required'),
  body('customerPhone').matches(/^\d{10}$/).withMessage('Phone must be exactly 10 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { vehicleNumber, vehicleType, color, brand, model, customerPhone, customerName } = req.body;

    // Check if vehicle already exists
    const existingVehicle = await pool.query(
      'SELECT * FROM VehicleMaster WHERE LOWER(VehicleNumber) = LOWER($1)',
      [vehicleNumber.trim()]
    );

    if (existingVehicle.rows.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Vehicle number already exists' 
      });
    }

    // Create new vehicle
    const result = await pool.query(
      `INSERT INTO VehicleMaster (VehicleNumber, VehicleType, Color, Brand, Model, CustomerPhone, CustomerName, CreatedAt, UpdatedAt)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING *`,
      [
        vehicleNumber.trim().toUpperCase(), 
        vehicleType || null, 
        color || null, 
        brand || null, 
        model || null, 
        customerPhone.trim(), 
        customerName ? customerName.trim() : null
      ]
    );

    res.status(201).json({ 
      success: true, 
      message: 'Vehicle added successfully',
      data: result.rows[0] 
    });
  } catch (error) {
    console.error('Create vehicle error:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ success: false, message: 'Vehicle number already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create vehicle' });
  }
});

/**
 * PUT /api/vehicles/:id
 * Update vehicle information
 */
router.put('/:id', [
  body('customerPhone').notEmpty().withMessage('Customer phone is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { vehicleType, color, brand, model, customerPhone, customerName } = req.body;

    const result = await pool.query(
      `UPDATE VehicleMaster 
       SET VehicleType = $1, Color = $2, Brand = $3, Model = $4, 
           CustomerPhone = $5, CustomerName = $6, UpdatedAt = CURRENT_TIMESTAMP
       WHERE Id = $7
       RETURNING *`,
      [vehicleType || null, color || null, brand || null, model || null, customerPhone, customerName || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({ success: false, message: 'Failed to update vehicle' });
  }
});

module.exports = router;
