/**
 * Profile Routes
 * Handles user profile endpoints
 * 
 * Database Tables:
 * - UserMaster (id, username, email, passwordhash, fullname, phonenumber, roleid, isactive)
 * - UserLocationMapping (id, userid, locationid, assignedat)
 * - ParkingLocationMaster (id, name, address, isactive)
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/profile
 * Get complete profile information for authenticated user
 * 
 * Rules:
 * - Use authenticateToken middleware
 * - Extract userId from JWT (req.user.id)
 * - NEVER accept userId from route params or query
 * - Fetch user details from UserMaster
 * - Fetch mapped locations using UserLocationMapping
 */
router.get('/', async (req, res) => {
  try {
    // CRITICAL: Get userId from JWT (req.user.id), NOT from request params/query
    const userId = req.user.id !== undefined ? req.user.id : req.user.Id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated' 
      });
    }

    // Fetch user details
    const userQuery = `
      SELECT
        u.Id,
        u.Username,
        u.FullName,
        u.Email,
        u.PhoneNumber
      FROM UserMaster u
      WHERE u.Id = $1
    `;

    // Fetch mapped locations
    const locationsQuery = `
      SELECT 
        pl.Id AS id,
        pl.Name AS name
      FROM UserLocationMapping ulm
      JOIN ParkingLocationMaster pl ON pl.Id = ulm.LocationId
      WHERE ulm.UserId = $1
        AND pl.IsActive = TRUE
      ORDER BY pl.Name ASC
    `;

    const [userResult, locationsResult] = await Promise.all([
      pool.query(userQuery, [userId]),
      pool.query(locationsQuery, [userId])
    ]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    const user = userResult.rows[0];
    
    // Handle both PascalCase and lowercase column names from PostgreSQL
    const userData = {
      id: user.Id !== undefined ? user.Id : user.id,
      username: user.Username !== undefined ? user.Username : user.username || '',
      fullname: user.FullName !== undefined ? user.FullName : user.fullname || '',
      email: user.Email !== undefined ? user.Email : user.email || '',
      phonenumber: user.PhoneNumber !== undefined ? user.PhoneNumber : user.phonenumber || ''
    };

    // Handle both PascalCase and lowercase column names for locations
    const locations = locationsResult.rows.map(row => ({
      id: row.id !== undefined ? row.id : (row.Id !== undefined ? row.Id : row.locationid),
      name: row.name !== undefined ? row.name : (row.Name !== undefined ? row.Name : row.locationname)
    }));

    res.json({
      success: true,
      data: {
        ...userData,
        locations: locations
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile information' 
    });
  }
});

module.exports = router;
