/**
 * Parking Location Routes
 * Handles CRUD operations for parking locations (hotels/malls/restaurants)
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/locations/my
 * Get locations mapped to the authenticated user
 * 
 * Extract userId from JWT
 * Join userlocationmapping + parkinglocationmaster
 * Return only active locations
 */
router.get('/my', async (req, res) => {
  try {
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    const query = `
      SELECT 
        pl.Id AS id,
        pl.Name AS name
      FROM UserLocationMapping ulm
      JOIN ParkingLocationMaster pl ON pl.Id = ulm.LocationId
      WHERE ulm.UserId = $1
        AND pl.IsActive = TRUE
      ORDER BY pl.Name ASC
    `;

    const result = await pool.query(query, [userId]);
    
    const locations = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : (row.Id !== undefined ? row.Id : row.locationid),
      name: row.name !== undefined ? row.name : (row.Name !== undefined ? row.Name : row.locationname)
    }));

    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get my locations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch locations' 
    });
  }
});

// Admin-only routes
router.use(authorizeRole('ADMIN'));

/**
 * GET /api/locations/assigned-to-me
 * Get locations assigned to the authenticated admin
 * Used for Add User form - admin can only assign users to their own locations
 * 
 * Extract adminUserId from JWT
 * Fetch locations mapped to this admin only
 */
router.get('/assigned-to-me', async (req, res) => {
  try {
    const adminUserId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!adminUserId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    const query = `
      SELECT 
        pl.Id AS id,
        pl.Name AS name
      FROM UserLocationMapping ulm
      JOIN ParkingLocationMaster pl ON pl.Id = ulm.LocationId
      WHERE ulm.UserId = $1
        AND pl.IsActive = TRUE
      ORDER BY pl.Name ASC
    `;

    const result = await pool.query(query, [adminUserId]);
    
    const locations = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : (row.Id !== undefined ? row.Id : row.locationid),
      name: row.name !== undefined ? row.name : (row.Name !== undefined ? row.Name : row.locationname)
    }));

    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get assigned locations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch assigned locations' 
    });
  }
});

/**
 * GET /api/locations
 * Get all parking locations
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM ParkingLocationMaster ORDER BY CreatedAt DESC'
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get locations error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch locations' });
  }
});

/**
 * GET /api/locations/:id
 * Get single location by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM ParkingLocationMaster WHERE Id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Location not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get location error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch location' });
  }
});

/**
 * POST /api/locations
 * Create new parking location
 */
router.post('/', [
  body('name').notEmpty().withMessage('Name is required'),
  body('address').notEmpty().withMessage('Address is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, address, latitude, longitude } = req.body;

    const result = await pool.query(
      `INSERT INTO ParkingLocationMaster (Name, Address, Latitude, Longitude, IsActive)
       VALUES ($1, $2, $3, $4, true)
       RETURNING *`,
      [name, address, latitude || null, longitude || null]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Create location error:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ success: false, message: 'Location name already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create location' });
  }
});

/**
 * PUT /api/locations/:id
 * Update parking location
 */
router.put('/:id', [
  body('name').notEmpty().withMessage('Name is required'),
  body('address').notEmpty().withMessage('Address is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { name, address, latitude, longitude, isActive } = req.body;

    const result = await pool.query(
      `UPDATE ParkingLocationMaster 
       SET Name = $1, Address = $2, Latitude = $3, Longitude = $4, 
           IsActive = $5, UpdatedAt = CURRENT_TIMESTAMP
       WHERE Id = $6
       RETURNING *`,
      [name, address, latitude || null, longitude || null, isActive !== undefined ? isActive : true, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Location not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ success: false, message: 'Failed to update location' });
  }
});

/**
 * DELETE /api/locations/:id
 * Deactivate parking location (soft delete)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE ParkingLocationMaster 
       SET IsActive = false, UpdatedAt = CURRENT_TIMESTAMP
       WHERE Id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Location not found' });
    }

    res.json({ success: true, message: 'Location deactivated successfully' });
  } catch (error) {
    console.error('Delete location error:', error);
    res.status(500).json({ success: false, message: 'Failed to deactivate location' });
  }
});

module.exports = router;
