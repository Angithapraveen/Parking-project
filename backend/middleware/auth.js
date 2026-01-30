/**
 * JWT Authentication Middleware
 * Validates JWT tokens and attaches user info to request
 */

const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

/**
 * Middleware to verify JWT token
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ success: false, message: 'Access token required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');
    
    // CRITICAL: Extract userId from JWT payload
    const userId = decoded.userId;
    
    if (!userId) {
      console.error('CRITICAL: userId is missing from JWT payload', { decoded });
      return res.status(401).json({ success: false, message: 'Invalid token: userId missing' });
    }

    console.log('JWT decoded userId:', userId, 'Type:', typeof userId);
    
    // Fetch user from database to ensure they're still active
    // Only fetch RoleName for display, NOT for authorization
    const userResult = await pool.query(
      'SELECT u.*, r.Name as RoleName FROM UserMaster u JOIN RoleMaster r ON u.RoleId = r.Id WHERE u.Id = $1 AND u.IsActive = true',
      [userId]
    );

    if (userResult.rows.length === 0) {
      console.error('User not found or inactive for userId:', userId);
      return res.status(401).json({ success: false, message: 'User not found or inactive' });
    }

    const dbUser = userResult.rows[0];
    
    // CRITICAL: Ensure userId and RoleName are always available in req.user
    // Handle both PascalCase and lowercase column names from PostgreSQL
    const dbUserId = dbUser.Id !== undefined ? dbUser.Id : dbUser.id;
    const dbRoleName = dbUser.RoleName !== undefined ? dbUser.RoleName : (dbUser.rolename || decoded.role);
    
    // Attach user data with explicit properties for consistency
    req.user = {
      ...dbUser,
      id: dbUserId,
      Id: dbUserId,
      RoleName: dbRoleName,
      rolename: dbRoleName
    };
    
    console.log('User authenticated:', { 
      userId: req.user.id, 
      email: req.user.Email || req.user.email,
      role: req.user.RoleName 
    });
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({ success: false, message: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(403).json({ success: false, message: 'Token expired' });
    }
    return res.status(500).json({ success: false, message: 'Authentication error' });
  }
};

/**
 * Middleware to check if user has required role
 */
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const userRole = (req.user.RoleName || req.user.rolename || '').toUpperCase();
    const authorizedRoles = roles.map(r => r.toUpperCase());

    if (!authorizedRoles.includes(userRole)) {
      console.warn(`Insufficient permissions for user ${req.user.id}. Role: ${userRole}, Required: ${authorizedRoles}`);
      return res.status(403).json({ 
        success: false, 
        message: 'Insufficient permissions' 
      });
    }

    next();
  };
};

module.exports = { authenticateToken, authorizeRole };
