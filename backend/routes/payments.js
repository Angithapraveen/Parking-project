/**
 * Payment Routes
 * Handles payment information and calculations
 * Note: This is a basic implementation. In production, integrate with payment gateways.
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

/**
 * Calculate parking duration and amount
 * Basic calculation: First hour free, then $2 per hour
 */
function calculateParkingFee(checkInTime, checkOutTime) {
  if (!checkOutTime) {
    return { duration: null, amount: 0, status: 'PENDING' };
  }

  const checkIn = new Date(checkInTime);
  const checkOut = new Date(checkOutTime);
  const diffMs = checkOut - checkIn;
  const diffHours = Math.ceil(diffMs / (1000 * 60 * 60)); // Round up to nearest hour

  // First hour free, then $2 per hour
  const amount = diffHours <= 1 ? 0 : (diffHours - 1) * 2;

  return {
    duration: diffHours,
    amount: amount,
    status: 'COMPLETED'
  };
}

/**
 * GET /api/payments/transaction/:transactionId
 * Get payment details for a transaction
 */
router.get('/transaction/:transactionId', async (req, res) => {
  try {
    const { transactionId } = req.params;

    const result = await pool.query(
      `SELECT pt.*, v.VehicleNumber, v.CustomerName
       FROM ParkingTransaction pt
       JOIN VehicleMaster v ON pt.VehicleId = v.Id
       WHERE pt.Id = $1`,
      [transactionId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const transaction = result.rows[0];
    const paymentInfo = calculateParkingFee(transaction.CheckInTime, transaction.CheckOutTime);

    res.json({
      success: true,
      data: {
        transactionId: transaction.Id,
        vehicleNumber: transaction.VehicleNumber,
        customerName: transaction.CustomerName,
        checkInTime: transaction.CheckInTime,
        checkOutTime: transaction.CheckOutTime,
        duration: paymentInfo.duration,
        amount: paymentInfo.amount,
        status: paymentInfo.status,
        paymentMethod: null, // Would be stored in a Payment table in production
        paidAt: transaction.CheckOutTime
      }
    });
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payment details' });
  }
});

/**
 * GET /api/payments/report
 * Get payment report with filters
 */
router.get('/report', async (req, res) => {
  try {
    const { locationId, startDate, endDate, driverId } = req.query;
    
    let query = `
      SELECT 
        pt.Id as TransactionId,
        pt.CheckInTime,
        pt.CheckOutTime,
        v.VehicleNumber,
        v.CustomerName,
        u.FullName as DriverName,
        pl.Name as LocationName
      FROM ParkingTransaction pt
      JOIN VehicleMaster v ON pt.VehicleId = v.Id
      JOIN UserMaster u ON pt.DriverId = u.Id
      JOIN ParkingSlotMaster ps ON pt.SlotId = ps.Id
      JOIN ParkingLocationMaster pl ON ps.LocationId = pl.Id
      WHERE pt.Status = 'COMPLETED' AND pt.CheckOutTime IS NOT NULL
    `;
    
    const params = [];
    let paramCount = 0;

    if (locationId) {
      paramCount++;
      query += ` AND ps.LocationId = $${paramCount}`;
      params.push(locationId);
    }

    if (startDate) {
      paramCount++;
      query += ` AND pt.CheckOutTime >= $${paramCount}`;
      params.push(startDate);
    }

    if (endDate) {
      paramCount++;
      query += ` AND pt.CheckOutTime <= $${paramCount}`;
      params.push(endDate);
    }

    if (driverId) {
      paramCount++;
      query += ` AND pt.DriverId = $${paramCount}`;
      params.push(driverId);
    }

    query += ' ORDER BY pt.CheckOutTime DESC';

    const result = await pool.query(query, params);

    // Calculate payment for each transaction
    const payments = result.rows.map(row => {
      const paymentInfo = calculateParkingFee(row.CheckInTime, row.CheckOutTime);
      return {
        ...row,
        duration: paymentInfo.duration,
        amount: paymentInfo.amount
      };
    });

    // Calculate totals
    const totals = payments.reduce((acc, payment) => {
      acc.totalAmount += payment.amount;
      acc.totalTransactions += 1;
      return acc;
    }, { totalAmount: 0, totalTransactions: 0 });

    res.json({
      success: true,
      data: payments,
      totals
    });
  } catch (error) {
    console.error('Get payment report error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payment report' });
  }
});

/**
 * POST /api/payments/record
 * Record payment (for future integration with payment gateways)
 */
router.post('/record', [
  body('transactionId').isInt().withMessage('Valid transaction ID is required'),
  body('paymentMethod').notEmpty().withMessage('Payment method is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { transactionId, paymentMethod, amount } = req.body;

    // Verify transaction exists and is completed
    const transactionResult = await pool.query(
      `SELECT * FROM ParkingTransaction 
       WHERE Id = $1 AND Status = 'COMPLETED'`,
      [transactionId]
    );

    if (transactionResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Completed transaction not found' 
      });
    }

    const transaction = transactionResult.rows[0];
    const calculatedPayment = calculateParkingFee(transaction.CheckInTime, transaction.CheckOutTime);

    // In production, this would insert into a Payment table
    // For now, we'll just return the payment record
    res.json({
      success: true,
      message: 'Payment recorded successfully',
      data: {
        transactionId,
        amount: amount || calculatedPayment.amount,
        paymentMethod,
        paidAt: new Date(),
        status: 'PAID'
      }
    });
  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({ success: false, message: 'Failed to record payment' });
  }
});

module.exports = router;
