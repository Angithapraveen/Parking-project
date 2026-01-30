/**
 * User Routes
 * Handles user-related endpoints
 * 
 * Database Tables:
 * - UserMaster (id, username, email, passwordhash, fullname, phonenumber, roleid, isactive)
 * - RoleMaster (id, name)
 * - UserLocationMapping (id, userid, locationid, assignedat)
 * - ParkingLocationMaster (id, name, address, isactive)
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/users/:id/locations
 * Get locations for a specific user (ADMIN only)
 */
router.get('/:id/locations', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid user ID' 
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
      id: row.id !== undefined ? row.id : row.Id,
      name: row.name !== undefined ? row.name : row.Name
    }));

    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get user locations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch user locations' 
    });
  }
});

/**
 * PUT /api/users/:id/locations
 * Update locations for a specific driver (ADMIN only)
 * Validates that admin can only assign locations they are mapped to
 */
router.put('/:id/locations', authorizeRole('ADMIN'), async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = parseInt(req.params.id, 10);
    const { locationIds } = req.body;
    const adminUserId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid user ID' 
      });
    }

    if (!Array.isArray(locationIds)) {
      return res.status(400).json({ 
        success: false, 
        message: 'locationIds must be an array' 
      });
    }

    // Verify user is a DRIVER
    const userCheck = await client.query(
      `SELECT u.Id, u.RoleId, r.Name as RoleName 
       FROM UserMaster u 
       JOIN RoleMaster r ON u.RoleId = r.Id 
       WHERE u.Id = $1`,
      [userId]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    const userRoleName = userCheck.rows[0].RoleName !== undefined ? userCheck.rows[0].RoleName : userCheck.rows[0].rolename;
    if (userRoleName !== 'DRIVER') {
      return res.status(403).json({ 
        success: false, 
        message: 'Can only update locations for DRIVER users' 
      });
    }

    // Fetch admin's assigned locations
    const adminLocationsQuery = `
      SELECT LocationId
      FROM UserLocationMapping
      WHERE UserId = $1
    `;
    const adminLocationsResult = await client.query(adminLocationsQuery, [adminUserId]);
    const adminLocationIds = adminLocationsResult.rows.map(row => 
      row.LocationId !== undefined ? row.LocationId : row.locationid
    );

    // Validate each locationId is in admin's assigned locations
    const locationIdsInt = locationIds.map(id => parseInt(id, 10)).filter(id => !isNaN(id));
    for (const locationId of locationIdsInt) {
      if (!adminLocationIds.includes(locationId)) {
        return res.status(403).json({ 
          success: false, 
          message: `Access denied: You cannot assign users to location ID ${locationId}. You can only assign users to locations you are mapped to.` 
        });
      }
    }

    await client.query('BEGIN');

    // Delete existing mappings
    await client.query(
      'DELETE FROM UserLocationMapping WHERE UserId = $1',
      [userId]
    );

    // Insert new mappings
    if (locationIdsInt.length > 0) {
      for (const locationId of locationIdsInt) {
        await client.query(
          'INSERT INTO UserLocationMapping (UserId, LocationId, AssignedAt) VALUES ($1, $2, CURRENT_TIMESTAMP)',
          [userId, locationId]
        );
      }
    }

    await client.query('COMMIT');

    // Fetch updated locations
    const updatedLocationsQuery = `
      SELECT 
        pl.Id AS id,
        pl.Name AS name
      FROM UserLocationMapping ulm
      JOIN ParkingLocationMaster pl ON pl.Id = ulm.LocationId
      WHERE ulm.UserId = $1
        AND pl.IsActive = TRUE
      ORDER BY pl.Name ASC
    `;
    const updatedLocationsResult = await client.query(updatedLocationsQuery, [userId]);
    const updatedLocations = updatedLocationsResult.rows.map(row => ({
      id: row.id !== undefined ? row.id : row.Id,
      name: row.name !== undefined ? row.name : row.Name
    }));

    res.json({
      success: true,
      message: 'Driver locations updated successfully',
      data: updatedLocations
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Update user locations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update user locations' 
    });
  } finally {
    client.release();
  }
});

/**
 * GET /api/users/locations
 * Get locations mapped to the authenticated user
 * 
 * NEVER trust frontend userId - ALWAYS use req.user.Id from JWT
 * 
 * SQL Query:
 * SELECT
 *   pl.Id AS id,
 *   pl.Name AS name
 * FROM UserLocationMapping ulm
 * JOIN ParkingLocationMaster pl ON pl.Id = ulm.LocationId
 * WHERE ulm.UserId = $1
 *   AND pl.IsActive = TRUE
 * ORDER BY pl.Name ASC
 */
router.get('/locations', async (req, res) => {
  try {
    // CRITICAL: Get userId from req.user (set by middleware from JWT)
    // Try multiple possible property names to handle PostgreSQL column name variations
    const userId = req.user.id !== undefined ? req.user.id : 
                   (req.user.Id !== undefined ? req.user.Id : 
                   (req.user.userId !== undefined ? req.user.userId : null));
    
    // FAIL LOUDLY if userId is undefined
    if (!userId) {
      console.error('CRITICAL: userId is undefined in locations API', {
        reqUser: req.user,
        reqUserKeys: Object.keys(req.user || {})
      });
      return res.status(401).json({ 
        success: false, 
        message: 'User not authenticated: userId missing' 
      });
    }

    console.log('Fetching locations for userId:', userId, 'Type:', typeof userId, 'req.user:', req.user);

    // Query with explicit column aliases to ensure consistent naming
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

    console.log('Locations query result:', {
      rowCount: result.rows.length,
      rows: result.rows
    });

    // Handle both PascalCase and lowercase column names from PostgreSQL
    const locations = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : (row.Id !== undefined ? row.Id : row.locationid),
      name: row.name !== undefined ? row.name : (row.Name !== undefined ? row.Name : row.locationname)
    }));

    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get user locations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch user locations' 
    });
  }
});

/**
 * GET /api/users/summary
 * Get user and role summary statistics
 * Only counts DRIVER users (ADMIN cannot see other admins)
 */
router.get('/summary', authorizeRole('ADMIN'), async (req, res) => {
  try {
    // Get DRIVER role ID
    const driverRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'");
    if (driverRoleResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        message: 'DRIVER role not found' 
      });
    }
    const driverRoleId = driverRoleResult.rows[0].Id !== undefined ? driverRoleResult.rows[0].Id : driverRoleResult.rows[0].id;

    // Total DRIVER users only
    const totalUsersResult = await pool.query('SELECT COUNT(*) as count FROM UserMaster WHERE RoleId = $1', [driverRoleId]);
    const totalUsers = parseInt(totalUsersResult.rows[0].count || totalUsersResult.rows[0].Count || 0, 10);

    // Active DRIVER users only
    const activeUsersResult = await pool.query('SELECT COUNT(*) as count FROM UserMaster WHERE RoleId = $1 AND IsActive = true', [driverRoleId]);
    const activeUsers = parseInt(activeUsersResult.rows[0].count || activeUsersResult.rows[0].Count || 0, 10);

    // Inactive DRIVER users
    const inactiveUsers = totalUsers - activeUsers;

    // Total roles (for display purposes)
    const totalRolesResult = await pool.query('SELECT COUNT(*) as count FROM RoleMaster');
    const totalRoles = parseInt(totalRolesResult.rows[0].count || totalRolesResult.rows[0].Count || 0, 10);

    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalRoles
      }
    });
  } catch (error) {
    console.error('Get users summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch users summary' 
    });
  }
});

/**
 * GET /api/users
 * Get all users with optional filters
 * ADMIN can only see DRIVER users (roleId = 2)
 * Query params: status (active/inactive), search (name/username/email), locationId
 */
router.get('/', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { status, search, locationId } = req.query;
    
    // Get DRIVER role ID
    const driverRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'DRIVER'");
    if (driverRoleResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        message: 'DRIVER role not found' 
      });
    }
    const driverRoleId = driverRoleResult.rows[0].Id !== undefined ? driverRoleResult.rows[0].Id : driverRoleResult.rows[0].id;
    
    let query = `
      SELECT 
        u.Id as id,
        u.Username as username,
        u.Email as email,
        u.FullName as fullname,
        u.PhoneNumber as phonenumber,
        u.IsActive as isactive,
        u.RoleId as roleid,
        r.Name as rolename
      FROM UserMaster u
      JOIN RoleMaster r ON u.RoleId = r.Id
      WHERE u.RoleId = $1
    `;
    
    const params = [driverRoleId];
    let paramIndex = 2;

    // Filter by status
    if (status === 'active') {
      query += ` AND u.IsActive = true`;
    } else if (status === 'inactive') {
      query += ` AND u.IsActive = false`;
    }

    // Filter by location
    if (locationId) {
      query += ` AND u.Id IN (
        SELECT UserId 
        FROM UserLocationMapping 
        WHERE LocationId = $${paramIndex}
      )`;
      params.push(parseInt(locationId, 10));
      paramIndex++;
    }

    // Search filter
    if (search && search.trim()) {
      query += ` AND (
        LOWER(u.FullName) LIKE $${paramIndex} OR
        LOWER(u.Username) LIKE $${paramIndex} OR
        LOWER(u.Email) LIKE $${paramIndex}
      )`;
      params.push(`%${search.trim().toLowerCase()}%`);
      paramIndex++;
    }

    query += ` ORDER BY u.FullName ASC`;

    const result = await pool.query(query, params);
    
    // Map results to handle column name variations
    const users = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : row.Id,
      username: row.username !== undefined ? row.username : row.Username,
      email: row.email !== undefined ? row.email : row.Email,
      fullname: row.fullname !== undefined ? row.fullname : row.FullName,
      phonenumber: row.phonenumber !== undefined ? row.phonenumber : row.PhoneNumber,
      isactive: row.isactive !== undefined ? row.isactive : row.IsActive,
      roleid: row.roleid !== undefined ? row.roleid : row.RoleId,
      rolename: row.rolename !== undefined ? row.rolename : row.RoleName
    }));

    // Fetch locations for each user
    const usersWithLocations = await Promise.all(
      users.map(async (user) => {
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
        const locationsResult = await pool.query(locationsQuery, [user.id]);
        const locations = locationsResult.rows.map(row => ({
          id: row.id !== undefined ? row.id : row.Id,
          name: row.name !== undefined ? row.name : row.Name
        }));
        return {
          ...user,
          locations
        };
      })
    );

    res.json({
      success: true,
      data: usersWithLocations
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch users' 
    });
  }
});

/**
 * POST /api/users
 * Create a new user
 */
router.post('/', authorizeRole('ADMIN'), async (req, res) => {
  const client = await pool.connect();
  try {
    const { fullName, username, email, phoneNumber, roleId, password, locationIds, isActive } = req.body;

    // Validation
    if (!fullName || !username || !email || !roleId || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Full name, username, email, role, and password are required' 
      });
    }

    // Check for duplicate username
    const usernameCheck = await client.query(
      'SELECT Id FROM UserMaster WHERE LOWER(Username) = LOWER($1)',
      [username.trim()]
    );
    if (usernameCheck.rows.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username already exists' 
      });
    }

    // Check for duplicate email
    const emailCheck = await client.query(
      'SELECT Id FROM UserMaster WHERE LOWER(Email) = LOWER($1)',
      [email.trim()]
    );
    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email already exists' 
      });
    }

    // Validate role exists
    const roleCheck = await client.query('SELECT Id FROM RoleMaster WHERE Id = $1', [roleId]);
    if (roleCheck.rows.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid role' 
      });
    }

    await client.query('BEGIN');

    // Insert user (password stored as plain text per existing system)
    const insertUserQuery = `
      INSERT INTO UserMaster (FullName, Username, Email, PhoneNumber, RoleId, PasswordHash, IsActive, CreatedAt, UpdatedAt)
      VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING Id, FullName, Username, Email, PhoneNumber, RoleId, IsActive
    `;
    
    const userResult = await client.query(insertUserQuery, [
      fullName.trim(),
      username.trim(),
      email.trim().toLowerCase(),
      phoneNumber ? phoneNumber.trim() : null,
      parseInt(roleId, 10),
      password.trim(), // Plain text password
      isActive !== undefined ? isActive : true
    ]);

    const newUser = userResult.rows[0];
    const userId = newUser.Id !== undefined ? newUser.Id : newUser.id;

    // Insert location mappings if provided
    // CRITICAL: Validate that admin can only assign locations they are mapped to
    if (locationIds && Array.isArray(locationIds) && locationIds.length > 0) {
      const adminUserId = req.user.id !== undefined ? req.user.id : req.user.Id;
      
      // Fetch admin's assigned locations
      const adminLocationsQuery = `
        SELECT LocationId
        FROM UserLocationMapping
        WHERE UserId = $1
      `;
      const adminLocationsResult = await client.query(adminLocationsQuery, [adminUserId]);
      const adminLocationIds = adminLocationsResult.rows.map(row => 
        row.LocationId !== undefined ? row.LocationId : row.locationid
      );
      
      // Validate each locationId is in admin's assigned locations
      for (const locationId of locationIds) {
        const locationIdInt = parseInt(locationId, 10);
        if (!adminLocationIds.includes(locationIdInt)) {
          await client.query('ROLLBACK');
          return res.status(403).json({ 
            success: false, 
            message: `Access denied: You cannot assign users to location ID ${locationIdInt}. You can only assign users to locations you are mapped to.` 
          });
        }
        
        await client.query(
          'INSERT INTO UserLocationMapping (UserId, LocationId, AssignedAt) VALUES ($1, $2, CURRENT_TIMESTAMP) ON CONFLICT (UserId, LocationId) DO NOTHING',
          [userId, locationIdInt]
        );
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: userId,
        fullname: newUser.FullName !== undefined ? newUser.FullName : newUser.fullname,
        username: newUser.Username !== undefined ? newUser.Username : newUser.username,
        email: newUser.Email !== undefined ? newUser.Email : newUser.email,
        phonenumber: newUser.PhoneNumber !== undefined ? newUser.PhoneNumber : newUser.phonenumber,
        roleid: newUser.RoleId !== undefined ? newUser.RoleId : newUser.roleid,
        isactive: newUser.IsActive !== undefined ? newUser.IsActive : newUser.isactive
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create user error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create user' 
    });
  } finally {
    client.release();
  }
});

/**
 * PUT /api/users/:id/status
 * Toggle user active/inactive status
 */
router.put('/:id/status', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { isActive } = req.body;
    const currentUserId = req.user.id !== undefined ? req.user.id : req.user.Id;

    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid user ID' 
      });
    }

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ 
        success: false, 
        message: 'isActive must be a boolean' 
      });
    }

    // Prevent self-deactivation
    if (userId === currentUserId && isActive === false) {
      return res.status(400).json({ 
        success: false, 
        message: 'You cannot deactivate your own account' 
      });
    }

    const updateQuery = `
      UPDATE UserMaster 
      SET IsActive = $1, UpdatedAt = CURRENT_TIMESTAMP
      WHERE Id = $2
      RETURNING Id, FullName, Username, Email, IsActive
    `;

    const result = await pool.query(updateQuery, [isActive, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    const updatedUser = result.rows[0];

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: {
        id: updatedUser.Id !== undefined ? updatedUser.Id : updatedUser.id,
        fullname: updatedUser.FullName !== undefined ? updatedUser.FullName : updatedUser.fullname,
        username: updatedUser.Username !== undefined ? updatedUser.Username : updatedUser.username,
        email: updatedUser.Email !== undefined ? updatedUser.Email : updatedUser.email,
        isactive: updatedUser.IsActive !== undefined ? updatedUser.IsActive : updatedUser.isactive
      }
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update user status' 
    });
  }
});

/**
 * GET /api/roles/summary
 * Get role summary with user counts and locations
 */
router.get('/roles/summary', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const rolesQuery = `
      SELECT 
        r.Id as id,
        r.Name as name,
        COUNT(DISTINCT u.Id) as usercount
      FROM RoleMaster r
      LEFT JOIN UserMaster u ON r.Id = u.RoleId AND u.IsActive = true
      GROUP BY r.Id, r.Name
      ORDER BY r.Name ASC
    `;

    const rolesResult = await pool.query(rolesQuery);
    
    const roles = await Promise.all(rolesResult.rows.map(async (role) => {
      const roleId = role.id !== undefined ? role.id : role.Id;
      const roleName = role.name !== undefined ? role.name : role.Name;
      const userCount = parseInt(role.usercount !== undefined ? role.usercount : role.UserCount || 0, 10);

      // Get locations for users in this role
      const locationsQuery = `
        SELECT DISTINCT pl.Id as id, pl.Name as name
        FROM UserMaster u
        JOIN UserLocationMapping ulm ON u.Id = ulm.UserId
        JOIN ParkingLocationMaster pl ON ulm.LocationId = pl.Id
        WHERE u.RoleId = $1 AND u.IsActive = true AND pl.IsActive = true
        ORDER BY pl.Name ASC
      `;

      const locationsResult = await pool.query(locationsQuery, [roleId]);
      const locations = locationsResult.rows.map(loc => ({
        id: loc.id !== undefined ? loc.id : loc.Id,
        name: loc.name !== undefined ? loc.name : loc.Name
      }));

      return {
        id: roleId,
        name: roleName,
        usercount: userCount,
        locations
      };
    }));

    res.json({
      success: true,
      data: roles
    });
  } catch (error) {
    console.error('Get roles summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch roles summary' 
    });
  }
});

/**
 * GET /api/roles
 * Get all roles for dropdown
 */
router.get('/roles', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const result = await pool.query('SELECT Id as id, Name as name FROM RoleMaster ORDER BY Name ASC');
    
    const roles = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : row.Id,
      name: row.name !== undefined ? row.name : row.Name
    }));

    res.json({
      success: true,
      data: roles
    });
  } catch (error) {
    console.error('Get roles error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch roles' 
    });
  }
});

/**
 * GET /api/locations/all
 * Get all active locations for multi-select
 */
router.get('/locations/all', authorizeRole('ADMIN'), async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT Id as id, Name as name FROM ParkingLocationMaster WHERE IsActive = true ORDER BY Name ASC'
    );
    
    const locations = result.rows.map(row => ({
      id: row.id !== undefined ? row.id : row.Id,
      name: row.name !== undefined ? row.name : row.Name
    }));

    res.json({
      success: true,
      data: locations
    });
  } catch (error) {
    console.error('Get all locations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch locations' 
    });
  }
});

module.exports = router;
