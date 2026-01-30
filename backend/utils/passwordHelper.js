/**
 * Password Helper Utilities
 * Uses bcrypt for secure password comparison
 */

const bcrypt = require('bcrypt');

/**
 * Compare plain text password with hashed password
 * @param {string} plainPassword - Plain text password from user input
 * @param {string} hashedPassword - Hashed password from database
 * @returns {Promise<boolean>} - True if passwords match, false otherwise
 */
const comparePassword = async (plainPassword, hashedPassword) => {
  try {
    // If stored password is not hashed (legacy plain text), compare directly
    // This handles migration from plain text to bcrypt
    if (!hashedPassword || hashedPassword.length < 60) {
      // bcrypt hashes are always 60 characters, so shorter = plain text
      return plainPassword === hashedPassword;
    }
    
    // Use bcrypt.compare for hashed passwords
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch (error) {
    console.error('Password comparison error:', error);
    return false;
  }
};

/**
 * Hash a plain text password
 * @param {string} plainPassword - Plain text password
 * @returns {Promise<string>} - Hashed password
 */
const hashPassword = async (plainPassword) => {
  const saltRounds = 10;
  return await bcrypt.hash(plainPassword, saltRounds);
};

module.exports = { comparePassword, hashPassword };
