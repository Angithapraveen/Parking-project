/**
 * Parking Status Routes
 * Handles parking status and slot management
 * 
 * Database Tables:
 * - ParkingLocationMaster (id, name, isactive)
 * - ParkingSlotMaster (id, locationid, slotnumber, status)
 * - UserLocationMapping (userid, locationid)
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { validateLocationAccess, buildLocationFilter } = require('../utils/locationValidator');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/parking/status/summary?locationId=
 * Get parking status summary (total, available, occupied, maintenance)
 */
router.get('/status/summary', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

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

    // Individual queries for accurate counts per location
    const totalResult = await pool.query(
      'SELECT COUNT(*) FROM ParkingSlotMaster WHERE LocationId = $1',
      [locationId]
    );

    const availableResult = await pool.query(
      "SELECT COUNT(*) FROM ParkingSlotMaster WHERE LocationId = $1 AND Status = 'AVAILABLE'",
      [locationId]
    );

    const occupiedResult = await pool.query(
      "SELECT COUNT(*) FROM ParkingSlotMaster WHERE LocationId = $1 AND Status = 'OCCUPIED'",
      [locationId]
    );

    const maintenanceResult = await pool.query(
      "SELECT COUNT(*) FROM ParkingSlotMaster WHERE LocationId = $1 AND Status = 'MAINTENANCE'",
      [locationId]
    );

    res.json({
      success: true,
      data: {
        total: parseInt(totalResult.rows[0].count || 0),
        available: parseInt(availableResult.rows[0].count || 0),
        occupied: parseInt(occupiedResult.rows[0].count || 0),
        maintenance: parseInt(maintenanceResult.rows[0].count || 0)
      }
    });
  } catch (error) {
    console.error('Get parking status summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch parking status summary' 
    });
  }
});

/**
 * GET /api/parking/status/slots?locationId=
 * Get list of parking slots with status
 */
router.get('/status/slots', async (req, res) => {
  try {
    const { locationId } = req.query;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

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

    // Query to get slots for the selected location (Default: order by SortOrder for "Custom Order")
    const query = `
      SELECT 
        ps.Id as id,
        ps.SlotNumber as slotnumber,
        ps.FloorNo as floorno,
        ps.Status as status,
        ps.SortOrder as sortorder,
        ps.LocationId as locationid,
        pl.Name as locationname
      FROM ParkingSlotMaster ps
      JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
      WHERE ps.LocationId = $1
      ORDER BY ps.SortOrder ASC, ps.Id ASC
    `;

    const result = await pool.query(query, [locationId]);
    
    const slots = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : row.Id,
      slotnumber: row.slotnumber !== undefined ? row.slotnumber : row.SlotNumber,
      floorno: row.floorno !== undefined ? row.floorno : (row.FloorNo || 0),
      status: row.status !== undefined ? row.status : row.Status,
      sortorder: row.sortorder !== undefined ? row.sortorder : (row.SortOrder || 0),
      locationid: row.locationid !== undefined ? row.locationid : row.LocationId,
      locationname: row.locationname !== undefined ? row.locationname : row.LocationName
    }));

    res.json({
      success: true,
      data: slots
    });
  } catch (error) {
    console.error('Get parking slots error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch parking slots' 
    });
  }
});

/**
 * PUT /api/parking/slots/:slotId
 * Update parking slot details (status and/or slot number)
 */
router.put('/slots/:slotId', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { slotId } = req.params;
    const { status, slotNumber, floorNo } = req.body;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    // Validate slotId is a number
    const slotIdNum = parseInt(slotId, 10);
    if (isNaN(slotIdNum)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid slot ID' 
      });
    }

    // Check if slot exists and user has access to its location
    const slotCheck = await pool.query(
      `SELECT ps.Id, ps.LocationId, ps.SlotNumber, ps.Status, ps.FloorNo
       FROM ParkingSlotMaster ps
       JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
       WHERE ps.Id = $1 AND pl.IsActive = TRUE`,
      [slotIdNum]
    );

    if (slotCheck.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Slot not found or location is inactive' 
      });
    }

    const slot = slotCheck.rows[0];
    const locationId = slot.LocationId !== undefined ? slot.LocationId : slot.locationid;

    // Validate user has access to this location
    const validation = await validateLocationAccess(userId, locationId);
    if (!validation.valid) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied to this location' 
      });
    }

    // Prepare update fields
    let updateFields = [];
    let queryParams = [];
    let paramIdx = 1;

    if (status) {
      const validStatuses = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid status' 
        });
      }
      updateFields.push(`Status = $${paramIdx++}`);
      queryParams.push(status);
    }

    if (slotNumber) {
      const trimmedSlot = slotNumber.trim().toUpperCase();
      if (trimmedSlot !== (slot.SlotNumber || slot.slotnumber)) {
        // Check for duplicate
        const duplicateCheck = await pool.query(
          'SELECT 1 FROM ParkingSlotMaster WHERE LocationId = $1 AND SlotNumber = $2 AND Id != $3',
          [locationId, trimmedSlot, slotIdNum]
        );
        if (duplicateCheck.rows.length > 0) {
          return res.status(400).json({ 
            success: false, 
            message: `Slot number "${trimmedSlot}" already exists for this location` 
          });
        }
      }
      updateFields.push(`SlotNumber = $${paramIdx++}`);
      queryParams.push(trimmedSlot);
    }

    if (floorNo !== undefined) {
      const floorNoInt = parseInt(floorNo, 10);
      if (isNaN(floorNoInt)) {
        return res.status(400).json({ success: false, message: 'Invalid floor number' });
      }
      updateFields.push(`FloorNo = $${paramIdx++}`);
      queryParams.push(floorNoInt);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    updateFields.push(`UpdatedAt = CURRENT_TIMESTAMP`);
    queryParams.push(slotIdNum);

    const updateQuery = `
      UPDATE ParkingSlotMaster 
      SET ${updateFields.join(', ')}
      WHERE Id = $${paramIdx}
      RETURNING Id, SlotNumber, Status, LocationId, FloorNo, SortOrder
    `;

    const result = await pool.query(updateQuery, queryParams);

    res.json({
      success: true,
      message: 'Slot updated successfully',
      data: {
        id: result.rows[0].Id !== undefined ? result.rows[0].Id : result.rows[0].id,
        slotnumber: result.rows[0].SlotNumber !== undefined ? result.rows[0].SlotNumber : result.rows[0].slotnumber,
        status: result.rows[0].Status !== undefined ? result.rows[0].Status : result.rows[0].status,
        floorno: result.rows[0].FloorNo !== undefined ? result.rows[0].FloorNo : result.rows[0].floorno,
        sortorder: result.rows[0].SortOrder !== undefined ? result.rows[0].SortOrder : result.rows[0].sortorder
      }
    });
  } catch (error) {
    console.error('Update slot error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update slot' 
    });
  }
});

/**
 * PUT /api/parking/slots/reorder
 * Bulk update parking slot sort order
 */
router.put('/reorder', authorizeRole('ADMIN'), async (req, res) => {
  const client = await pool.connect();
  try {
    const { locationId, orders } = req.body;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (!locationId || !orders || !Array.isArray(orders)) {
      return res.status(400).json({ success: false, message: 'locationId and orders array are required' });
    }

    // Validate location access
    const validation = await validateLocationAccess(userId, locationId);
    if (!validation.valid) {
      return res.status(403).json({ success: false, message: 'Access denied to this location' });
    }

    await client.query('BEGIN');

    for (const item of orders) {
      await client.query(
        'UPDATE ParkingSlotMaster SET SortOrder = $1 WHERE Id = $2 AND LocationId = $3',
        [item.sortorder, item.id, locationId]
      );
    }

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Slot order updated successfully'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Reorder slots error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update slot order' 
    });
  } finally {
    client.release();
  }
});

/**
 * PUT /api/parking/slots/:slotId/status
 * @deprecated Use PUT /api/parking/slots/:slotId instead
 */
router.put('/slots/:slotId/status', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { slotId } = req.params;
    const { status } = req.body;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    // Simply redirect to the generic update logic or implement it here
    const updateQuery = `
      UPDATE ParkingSlotMaster 
      SET Status = $1, UpdatedAt = CURRENT_TIMESTAMP
      WHERE Id = $2
      RETURNING Id, SlotNumber, Status, LocationId
    `;
    const result = await pool.query(updateQuery, [status, slotId]);
    res.json({ success: true, message: 'Status updated', data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update status' });
  }
});


/**
 * POST /api/parking/slots
 * Add new parking slot
 * 
 * Middleware: Admin only
 * Request body: { locationId, slotNumber, status }
 */
router.post('/slots', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { locationId, slotNumber, status, floorNo } = req.body;
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;

    // 1. Basic validation
    if (!locationId || !slotNumber || !status) {
      return res.status(400).json({ 
        success: false, 
        message: 'locationId, slotNumber, and status are required' 
      });
    }

    const floorNoInt = floorNo !== undefined ? parseInt(floorNo, 10) : 0;
    if (isNaN(floorNoInt)) {
      return res.status(400).json({ success: false, message: 'Invalid floor number' });
    }

    // 2. Validate status value
    const validStatuses = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid status. Must be one of: AVAILABLE, OCCUPIED, MAINTENANCE' 
      });
    }

    // 3. Validate location access for this user
    const validation = await validateLocationAccess(userId, locationId);
    if (!validation.valid) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied to this location' 
      });
    }

    // 4. Check for duplicate slot number in this location
    const duplicateCheck = await pool.query(
      'SELECT 1 FROM ParkingSlotMaster WHERE LocationId = $1 AND SlotNumber = $2',
      [locationId, slotNumber]
    );

    if (duplicateCheck.rows.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Slot number "${slotNumber}" already exists for this location` 
      });
    }

    // 5. Insert new slot
    const insertQuery = `
      INSERT INTO ParkingSlotMaster (LocationId, SlotNumber, Status, FloorNo, CreatedAt, UpdatedAt)
      VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING Id, SlotNumber, Status, LocationId, FloorNo, SortOrder
    `;

    const result = await pool.query(insertQuery, [locationId, slotNumber, status, floorNoInt]);

    res.status(201).json({
      success: true,
      message: 'Parking slot added successfully',
      data: {
        id: result.rows[0].Id !== undefined ? result.rows[0].Id : result.rows[0].id,
        slotnumber: result.rows[0].SlotNumber !== undefined ? result.rows[0].SlotNumber : result.rows[0].slotnumber,
        status: result.rows[0].Status !== undefined ? result.rows[0].Status : result.rows[0].status,
        floorno: result.rows[0].FloorNo !== undefined ? result.rows[0].FloorNo : result.rows[0].floorno,
        sortorder: result.rows[0].SortOrder !== undefined ? result.rows[0].SortOrder : result.rows[0].sortorder,
        locationid: result.rows[0].LocationId !== undefined ? result.rows[0].LocationId : result.rows[0].locationid
      }
    });
  } catch (error) {
    console.error('Add new slot error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to add new parking slot' 
    });
  }
});

module.exports = router;
