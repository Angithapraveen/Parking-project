/**
 * Parking Slot Routes
 * Handles CRUD operations for parking slots
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/slots
 * Get all parking slots (optionally filtered by location)
 */
router.get('/', async (req, res) => {
  try {
    const { locationId } = req.query;
    let query = 'SELECT * FROM ParkingSlotMaster';
    let params = [];

    if (locationId) {
      query += ' WHERE LocationId = $1';
      params.push(locationId);
    }

    query += ' ORDER BY LocationId, SlotNumber';

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch slots' });
  }
});

/**
 * GET /api/slots/:id
 * Get single slot by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM ParkingSlotMaster WHERE Id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Slot not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get slot error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch slot' });
  }
});

/**
 * POST /api/slots
 * Create new parking slot (Admin only)
 */
router.post('/', authorizeRole('ADMIN'), [
  body('locationId').isInt().withMessage('Valid location ID is required'),
  body('slotNumber').notEmpty().withMessage('Slot number is required'),
  body('status').isIn(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { locationId, slotNumber, status } = req.body;

    // Verify location exists
    const locationCheck = await pool.query(
      'SELECT Id FROM ParkingLocationMaster WHERE Id = $1 AND IsActive = true',
      [locationId]
    );

    if (locationCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Location not found or inactive' });
    }

    const result = await pool.query(
      `INSERT INTO ParkingSlotMaster (LocationId, SlotNumber, Status)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [locationId, slotNumber, status || 'AVAILABLE']
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Create slot error:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ 
        success: false, 
        message: 'Slot number already exists for this location' 
      });
    }
    res.status(500).json({ success: false, message: 'Failed to create slot' });
  }
});

/**
 * PUT /api/slots/:id
 * Update parking slot status
 */
router.put('/:id', [
  body('status').isIn(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { status, slotNumber } = req.body;

    let updateQuery, queryParams;
    if (slotNumber) {
      updateQuery = `UPDATE ParkingSlotMaster 
                     SET Status = $1, SlotNumber = $2, UpdatedAt = CURRENT_TIMESTAMP
                     WHERE Id = $3
                     RETURNING *`;
      queryParams = [status, slotNumber, id];
    } else {
      updateQuery = `UPDATE ParkingSlotMaster 
                     SET Status = $1, UpdatedAt = CURRENT_TIMESTAMP
                     WHERE Id = $2
                     RETURNING *`;
      queryParams = [status, id];
    }

    const result = await pool.query(updateQuery, queryParams);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Slot not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Update slot error:', error);
    res.status(500).json({ success: false, message: 'Failed to update slot' });
  }
});

/**
 * DELETE /api/slots/:id
 * Delete parking slot (Admin only)
 */
router.delete('/:id', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if slot is currently occupied
    const occupiedCheck = await pool.query(
      `SELECT COUNT(*) as count FROM ParkingTransaction 
       WHERE SlotId = $1 AND Status = 'ACTIVE'`,
      [id]
    );

    if (parseInt(occupiedCheck.rows[0].count) > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete slot with active parking transaction' 
      });
    }

    const result = await pool.query(
      'DELETE FROM ParkingSlotMaster WHERE Id = $1 RETURNING Id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Slot not found' });
    }

    res.json({ success: true, message: 'Slot deleted successfully' });
  } catch (error) {
    console.error('Delete slot error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete slot' });
  }
});

module.exports = router;
