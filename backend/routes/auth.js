/**
 * Authentication Routes
 * Clean implementation based on database schema
 * 
 * Database Tables:
 * - UserMaster (id, username, email, passwordhash, fullname, phonenumber, roleid, isactive)
 * - RoleMaster (id, name)
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const { comparePassword } = require('../utils/passwordHelper');

/**
 * POST /api/auth/web/login
 * Web Admin login endpoint
 * 
 * Rules (STRICT ORDER):
 * 1. Find user by email (case-insensitive, trimmed)
 * 2. If not found → 401 "Invalid email or password"
 * 3. Validate password with bcrypt
 * 4. If password mismatch → 401 "Invalid email or password"
 * 5. If isactive = false → 403 "Account is inactive"
 * 6. If roleid != 1 (ADMIN) → 403 "Access denied – Admin only"
 * 7. On success → return token, userId, roleId, locationIds
 */
router.post('/web/login', [
  body('email').isEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required')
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

    const { email, password } = req.body;
    
    // Normalize inputs
    const normalizedEmail = email ? email.trim().toLowerCase() : '';
    const normalizedPassword = password ? password.trim() : '';

    // 1. Find user by email (case-insensitive)
    // Join with RoleMaster to get role name
    const userQuery = `
      SELECT 
        u.Id,
        u.Email,
        u.PasswordHash,
        u.FullName,
        u.RoleId,
        u.IsActive,
        r.Name as RoleName
      FROM UserMaster u
      JOIN RoleMaster r ON u.RoleId = r.Id
      WHERE LOWER(TRIM(u.Email)) = $1
    `;

    const userResult = await pool.query(userQuery, [normalizedEmail]);

    // 2. If user not found
    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    const user = userResult.rows[0];

    // 3. Compare password using bcrypt (validate password first)
    // Handle both PascalCase and lowercase column names
    const passwordHash = user.PasswordHash !== undefined ? user.PasswordHash : user.passwordhash;
    const isPasswordValid = await comparePassword(normalizedPassword, passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // 4. Check isactive (handle both PascalCase and lowercase)
    const isActive = user.IsActive !== undefined ? user.IsActive : user.isactive;
    if (isActive === false) {
      return res.status(403).json({ 
        success: false, 
        message: 'Account is inactive' 
      });
    }

    // 5. Check roleid = 1 (ADMIN) or roleid = 3 (OWNER) - Use INTEGER comparison
    // Handle both PascalCase and lowercase column names from PostgreSQL
    const roleId = user.RoleId !== undefined ? user.RoleId : user.roleid;
    const roleName = user.RoleName !== undefined ? user.RoleName : user.rolename;
    // Convert to integer for strict comparison (handle string returns from PostgreSQL)
    const roleIdInt = parseInt(roleId, 10);
    // Get role IDs for ADMIN and OWNER
    const adminRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'ADMIN'");
    const ownerRoleResult = await pool.query("SELECT Id FROM RoleMaster WHERE Name = 'OWNER'");
    const adminRoleId = adminRoleResult.rows[0]?.Id || adminRoleResult.rows[0]?.id || 1;
    const ownerRoleId = ownerRoleResult.rows[0]?.Id || ownerRoleResult.rows[0]?.id || 3;
    
    if (roleIdInt !== adminRoleId && roleIdInt !== ownerRoleId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied – Admin or Owner only' 
      });
    }

    // 6. Generate JWT token
    // CRITICAL: Extract userId from database result (handle both PascalCase and lowercase)
    const userId = user.Id !== undefined ? user.Id : user.id;
    const fullName = user.FullName !== undefined ? user.FullName : user.fullname;
    const finalRoleName = user.RoleName !== undefined ? user.RoleName : user.rolename;
    
    // CRITICAL: JWT payload MUST use userId (not id) - this is what middleware expects
    if (!userId) {
      console.error('CRITICAL: userId is undefined in login response', { user });
      return res.status(500).json({ 
        success: false, 
        message: 'Login failed: User ID not found' 
      });
    }

    // 7. Fetch user's assigned location IDs
    const locationsQuery = `
      SELECT LocationId
      FROM UserLocationMapping
      WHERE UserId = $1
    `;
    const locationsResult = await pool.query(locationsQuery, [userId]);
    const locationIds = locationsResult.rows.map(row => 
      row.LocationId !== undefined ? row.LocationId : row.locationid
    );

    console.log('Creating JWT for userId:', userId, 'Role:', finalRoleName, 'Locations:', locationIds);
    
    // Generate JWT token with userId, roleId, and locationIds
    const token = jwt.sign(
      { 
        userId: userId,
        roleId: roleIdInt,
        role: finalRoleName,
        locationIds: locationIds
      },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // Return success response
    res.json({
      success: true,
      token,
      user: {
        id: userId,
        role: finalRoleName
      },
      userId: userId,
      fullname: fullName || '',
      roleid: roleIdInt,
      rolename: finalRoleName,
      locationIds: locationIds
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed. Please try again.' 
    });
  }
});

/**
 * POST /api/auth/mobile/login
 * Mobile Driver login endpoint
 * 
 * Rules (STRICT ORDER):
 * 1. Find user by email OR phone number
 * 2. If not found → 401 "Invalid credentials"
 * 3. Validate password with bcrypt
 * 4. If password mismatch → 401 "Invalid credentials"
 * 5. If isactive = false → 403 "User inactive"
 * 6. If roleid != 2 (DRIVER) → 403 "Access denied – Driver only"
 * 7. On success → return token, userId, roleId, locationIds
 */
router.post('/mobile/login', [
  body('identifier').notEmpty().withMessage('Email or phone number required'),
  body('password').notEmpty().withMessage('Password required')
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

    const { identifier, password } = req.body;
    
    // Normalize inputs
    const normalizedIdentifier = identifier ? identifier.trim() : '';
    const normalizedPassword = password ? password.trim() : '';

    // 1. Find user by email OR phone number (case-insensitive for email)
    const userQuery = `
      SELECT 
        u.Id,
        u.Email,
        u.PhoneNumber,
        u.PasswordHash,
        u.FullName,
        u.RoleId,
        u.IsActive,
        r.Name as RoleName
      FROM UserMaster u
      JOIN RoleMaster r ON u.RoleId = r.Id
      WHERE (LOWER(TRIM(u.Email)) = LOWER($1) OR TRIM(u.PhoneNumber) = $1)
    `;

    const userResult = await pool.query(userQuery, [normalizedIdentifier]);

    // 2. If user not found
    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const user = userResult.rows[0];

    // 3. Compare password using bcrypt
    const passwordHash = user.PasswordHash !== undefined ? user.PasswordHash : user.passwordhash;
    const isPasswordValid = await comparePassword(normalizedPassword, passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // 4. Check isactive
    const isActive = user.IsActive !== undefined ? user.IsActive : user.isactive;
    if (isActive === false) {
      return res.status(403).json({ 
        success: false, 
        message: 'User inactive' 
      });
    }

    // 5. Check roleid = 2 (DRIVER only)
    const roleId = user.RoleId !== undefined ? user.RoleId : user.roleid;
    const roleIdInt = parseInt(roleId, 10);
    if (roleIdInt !== 2) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied – Driver only' 
      });
    }

    // 6. Extract user data
    const userId = user.Id !== undefined ? user.Id : user.id;
    const fullName = user.FullName !== undefined ? user.FullName : user.fullname;
    const roleName = user.RoleName !== undefined ? user.RoleName : user.rolename;
    
    if (!userId) {
      console.error('CRITICAL: userId is undefined in mobile login response', { user });
      return res.status(500).json({ 
        success: false, 
        message: 'Login failed: User ID not found' 
      });
    }

    // 7. Fetch user's assigned location IDs
    const locationsQuery = `
      SELECT LocationId
      FROM UserLocationMapping
      WHERE UserId = $1
    `;
    const locationsResult = await pool.query(locationsQuery, [userId]);
    const locationIds = locationsResult.rows.map(row => 
      row.LocationId !== undefined ? row.LocationId : row.locationid
    );

    console.log('Creating JWT for mobile userId:', userId, 'Role:', roleName, 'Locations:', locationIds);
    
    // Generate JWT token with userId, roleId, and locationIds
    const token = jwt.sign(
      { 
        userId: userId,
        roleId: roleIdInt,
        role: roleName,
        locationIds: locationIds
      },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // Return success response
    res.json({
      success: true,
      token,
      user: {
        id: userId,
        role: roleName
      },
      userId: userId,
      fullname: fullName || '',
      roleid: roleIdInt,
      rolename: roleName,
      locationIds: locationIds
    });
  } catch (error) {
    console.error('Mobile login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed. Please try again.' 
    });
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user info
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    
    // Handle both PascalCase and lowercase column names
    const userId = user.Id !== undefined ? user.Id : user.id;
    const userEmail = user.Email !== undefined ? user.Email : user.email;
    const userFullName = user.FullName !== undefined ? user.FullName : user.fullname;
    const userUsername = user.Username !== undefined ? user.Username : user.username;
    const userRoleName = user.RoleName !== undefined ? user.RoleName : user.rolename;
    
    res.json({
      success: true,
      user: {
        id: userId,
        username: userUsername || '',
        fullname: userFullName || '',
        email: userEmail || '',
        rolename: userRoleName || ''
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch user info' 
    });
  }
});

module.exports = router;
