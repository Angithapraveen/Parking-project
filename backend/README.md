# Valet Parking Management System - Backend

Backend API server built with Node.js, Express.js, and PostgreSQL.

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` file with your database credentials and JWT secret.

3. **Create Database**
   ```sql
   CREATE DATABASE valet_parking_db;
   ```

4. **Run Migrations**
   ```bash
   npm run migrate
   ```
   This will create all tables and insert default admin user.

5. **Start Server**
   ```bash
   # Development mode (with nodemon)
   npm run dev

   # Production mode
   npm start
   ```

## Default Admin Credentials

- **Email:** admin@valetparking.com
- **Password:** admin123

⚠️ **Change the default password after first login!**

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user info

### Locations
- `GET /api/locations` - Get all locations
- `GET /api/locations/:id` - Get location by ID
- `POST /api/locations` - Create location (Admin only)
- `PUT /api/locations/:id` - Update location (Admin only)
- `DELETE /api/locations/:id` - Deactivate location (Admin only)

### Drivers
- `GET /api/drivers` - Get all drivers
- `GET /api/drivers/:id` - Get driver by ID
- `POST /api/drivers` - Create driver (Admin only)
- `PUT /api/drivers/:id` - Update driver
- `DELETE /api/drivers/:id` - Deactivate driver (Admin only)

### Slots
- `GET /api/slots` - Get all slots (filter by locationId)
- `GET /api/slots/:id` - Get slot by ID
- `POST /api/slots` - Create slot (Admin only)
- `PUT /api/slots/:id` - Update slot status
- `DELETE /api/slots/:id` - Delete slot (Admin only)

### Vehicles
- `GET /api/vehicles` - Get all vehicles
- `GET /api/vehicles/:id` - Get vehicle by ID
- `POST /api/vehicles` - Create/find vehicle
- `PUT /api/vehicles/:id` - Update vehicle

### Transactions
- `GET /api/transactions` - Get all transactions (with filters)
- `GET /api/transactions/active` - Get active transactions
- `GET /api/transactions/:id` - Get transaction by ID
- `POST /api/transactions/checkin` - Check-in vehicle
- `POST /api/transactions/:id/checkout` - Check-out vehicle
- `POST /api/transactions/:id/request-return` - Request vehicle return
- `PUT /api/transactions/:id` - Update transaction (Admin only)

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/recent-transactions` - Get recent transactions

### Payments
- `GET /api/payments/transaction/:transactionId` - Get payment details
- `GET /api/payments/report` - Get payment report
- `POST /api/payments/record` - Record payment

### WhatsApp
- `GET /api/whatsapp/logs` - Get WhatsApp logs
- `POST /api/whatsapp/logs` - Create WhatsApp log
- `GET /api/whatsapp/return-requests` - Get return requests

## Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

## Error Response Format

```json
{
  "success": false,
  "message": "Error message"
}
```

## Success Response Format

```json
{
  "success": true,
  "data": { ... }
}
```
