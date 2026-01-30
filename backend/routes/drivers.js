/**
 * Driver Management Routes
 * Handles CRUD operations for drivers
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { pool } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/drivers
 * Get all drivers (Admin only) or current driver info
 */
router.get('/', async (req, res) => {
  try {
    if (req.user.RoleName === 'ADMIN') {
      const result = await pool.query(
        `SELECT u.*, r.Name as RoleName 
         FROM UserMaster u 
         JOIN RoleMaster r ON u.RoleId = r.Id 
         WHERE r.Name = 'DRIVER'
         ORDER BY u.CreatedAt DESC`
      );
      res.json({ success: true, data: result.rows });
    } else {
      // Driver can only see their own info
      res.json({ success: true, data: [req.user] });
    }
  } catch (error) {
    console.error('Get drivers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch drivers' });
  }
});

/**
 * GET /api/drivers/:id
 * Get driver by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Drivers can only access their own data unless admin
    if (req.user.RoleName !== 'ADMIN' && req.user.Id !== parseInt(id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const result = await pool.query(
      `SELECT u.*, r.Name as RoleName 
       FROM UserMaster u 
       JOIN RoleMaster r ON u.RoleId = r.Id 
       WHERE u.Id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get driver error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch driver' });
  }
});

/**
 * POST /api/drivers
 * Create new driver (Admin only)
 */
router.post('/', authorizeRole('ADMIN'), [
  body('username').notEmpty().withMessage('Username is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('fullName').notEmpty().withMessage('Full name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, email, password, fullName, phoneNumber } = req.body;

    // Get DRIVER role ID
    const roleResult = await pool.query(
      "SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'"
    );

    if (roleResult.rows.length === 0) {
      return res.status(500).json({ success: false, message: 'Driver role not found' });
    }

    const driverRoleId = roleResult.rows[0].Id;

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO UserMaster (Username, Email, PasswordHash, FullName, PhoneNumber, RoleId, IsActive)
       VALUES ($1, $2, $3, $4, $5, $6, true)
       RETURNING Id, Username, Email, FullName, PhoneNumber, IsActive, CreatedAt`,
      [username, email, passwordHash, fullName, phoneNumber || null, driverRoleId]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Create driver error:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ 
        success: false, 
        message: 'Username or email already exists' 
      });
    }
    res.status(500).json({ success: false, message: 'Failed to create driver' });
  }
});

/**
 * PUT /api/drivers/:id
 * Update driver
 */
router.put('/:id', [
  body('fullName').notEmpty().withMessage('Full name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { fullName, phoneNumber, isActive } = req.body;

    // Drivers can only update their own data unless admin
    if (req.user.RoleName !== 'ADMIN' && req.user.Id !== parseInt(id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Admin can update isActive, drivers cannot
    let updateQuery, queryParams;
    if (req.user.RoleName === 'ADMIN' && isActive !== undefined) {
      updateQuery = `UPDATE UserMaster 
                     SET FullName = $1, PhoneNumber = $2, IsActive = $3, UpdatedAt = CURRENT_TIMESTAMP
                     WHERE Id = $4
                     RETURNING Id, Username, Email, FullName, PhoneNumber, IsActive, UpdatedAt`;
      queryParams = [fullName, phoneNumber || null, isActive, id];
    } else {
      updateQuery = `UPDATE UserMaster 
                     SET FullName = $1, PhoneNumber = $2, UpdatedAt = CURRENT_TIMESTAMP
                     WHERE Id = $3
                     RETURNING Id, Username, Email, FullName, PhoneNumber, IsActive, UpdatedAt`;
      queryParams = [fullName, phoneNumber || null, id];
    }

    const result = await pool.query(updateQuery, queryParams);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Update driver error:', error);
    res.status(500).json({ success: false, message: 'Failed to update driver' });
  }
});

/**
 * DELETE /api/drivers/:id
 * Deactivate driver (Admin only)
 */
router.delete('/:id', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE UserMaster 
       SET IsActive = false, UpdatedAt = CURRENT_TIMESTAMP
       WHERE Id = $1
       RETURNING Id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    res.json({ success: true, message: 'Driver deactivated successfully' });
  } catch (error) {
    console.error('Delete driver error:', error);
    res.status(500).json({ success: false, message: 'Failed to deactivate driver' });
  }
});

module.exports = router;
