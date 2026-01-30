/**
 * Location Access Validator
 * Ensures users can only access locations mapped to them
 * 
 * Database Tables:
 * - UserLocationMapping (id, userid, locationid, assignedat)
 * - ParkingLocationMaster (id, name, address, isactive)
 */

const { pool } = require('../config/database');

/**
 * Validates if a user has access to a specific location
 * @param {number} userId - User ID
 * @param {number|null} locationId - Location ID (null for "all locations")
 * @returns {Promise<{valid: boolean, userLocationIds: number[]}>}
 */
async function validateLocationAccess(userId, locationId) {
  try {
    // Get all locations mapped to the user
    const userLocationsQuery = `
      SELECT LocationId
      FROM UserLocationMapping
      WHERE UserId = $1
    `;
    const userLocationsResult = await pool.query(userLocationsQuery, [userId]);
    const userLocationIds = userLocationsResult.rows.map(row => row.LocationId || row.locationid);

    // If no locationId provided (all locations), return user's locations
    if (!locationId) {
      return {
        valid: true,
        userLocationIds
      };
    }

    // Check if the requested locationId is in user's mapped locations
    const isValid = userLocationIds.includes(parseInt(locationId));

    return {
      valid: isValid,
      userLocationIds
    };
  } catch (error) {
    console.error('Location validation error:', error);
    return {
      valid: false,
      userLocationIds: []
    };
  }
}

/**
 * Builds location filter SQL clause for user's mapped locations
 * @param {number[]} userLocationIds - Array of location IDs user has access to
 * @param {number|null} locationId - Specific location ID (null for all)
 * @param {number} paramIndex - Starting parameter index (e.g., 1 for $1)
 * @returns {Object} { clause: string, params: any[] }
 */
function buildLocationFilter(userLocationIds, locationId, paramIndex = 1) {
  if (userLocationIds.length === 0) {
    return {
      clause: 'AND 1=0', // No access - return empty results
      params: []
    };
  }

  if (locationId) {
    // Filter by specific location (already validated)
    return {
      clause: `AND ps.LocationId = $${paramIndex}`,
      params: [locationId]
    };
  } else {
    // Filter by all user's mapped locations
    const placeholders = userLocationIds.map((_, index) => `$${paramIndex + index}`).join(', ');
    return {
      clause: `AND ps.LocationId IN (${placeholders})`,
      params: userLocationIds
    };
  }
}

module.exports = {
  validateLocationAccess,
  buildLocationFilter
};
