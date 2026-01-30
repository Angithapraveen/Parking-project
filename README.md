# Valet Parking Management System

A complete, production-ready **Valet Parking Management System** that supports multiple hotels, malls, and restaurants. Built with modern technologies for backend, admin web application, and driver mobile app.

## 🏗️ Project Structure

```
Parking Project/
├── backend/              # Node.js + Express + PostgreSQL API
├── admin-web/            # Vue 3 Admin Web Application
├── driver-app/           # Flutter Driver Mobile App
└── database/             # PostgreSQL Schema Scripts
```

## 🚀 Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **PostgreSQL** - Database
- **JWT** - Authentication
- **bcrypt** - Password hashing

### Admin Web App
- **Vue 3** - Frontend framework
- **Vite** - Build tool
- **Pinia** - State management
- **Axios** - HTTP client
- **Vue Router** - Routing

### Driver Mobile App
- **Flutter** - Cross-platform mobile framework
- **Provider** - State management
- **HTTP** - API communication
- **SharedPreferences** - Local storage

## 📋 Features

### Admin Web Application
- ✅ Admin login with JWT authentication
- ✅ Dashboard with location-based statistics
- ✅ Location management (hotels/malls/restaurants)
- ✅ Driver management
- ✅ Parking slot management
- ✅ Active parking monitoring
- ✅ Parking history & reports
- ✅ Payment management
- ✅ WhatsApp activity logs
- ✅ Admin profile

### Driver Mobile Application
- ✅ Driver login
- ✅ Dashboard overview
- ✅ New parking check-in
- ✅ Active parking management
- ✅ Vehicle checkout
- ✅ Transaction history

### Backend API
- ✅ RESTful API endpoints
- ✅ JWT authentication
- ✅ Role-based authorization (ADMIN/DRIVER)
- ✅ Complete CRUD operations
- ✅ Transaction management
- ✅ Payment calculations
- ✅ WhatsApp log tracking

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v16+)
- PostgreSQL (v12+)
- Flutter SDK (v3.0+)
- npm/yarn

### 1. Database Setup

```bash
# Create PostgreSQL database
createdb valet_parking_db

# Run migration script
cd backend
npm install
npm run migrate
```

Or use the SQL script:
```bash
psql -U postgres -d valet_parking_db -f ../database/schema.sql
```

### 2. Backend Setup

```bash
cd backend
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your database credentials

# Start server
npm run dev
```

Backend will run on `http://localhost:3000`

### 3. Admin Web App Setup

```bash
cd admin-web
npm install
npm run dev
```

Admin app will run on `http://localhost:5173`

### 4. Driver Mobile App Setup

```bash
cd driver-app
flutter pub get

# Configure API base URL in lib/services/api_service.dart
# For Android Emulator: http://10.0.2.2:3000/api
# For iOS Simulator: http://localhost:3000/api
# For Physical Device: http://YOUR_IP:3000/api

flutter run
```

## 🔐 Default Credentials

**Admin Login:**
- Email: `admin@valetparking.com`
- Password: `admin123`

⚠️ **Change the default password after first login!**

## 📊 Database Schema

The system includes the following tables:
- `RoleMaster` - User roles (ADMIN, DRIVER)
- `UserMaster` - User accounts
- `ParkingLocationMaster` - Parking locations
- `ParkingSlotMaster` - Parking slots per location
- `VehicleMaster` - Vehicle information
- `ParkingTransaction` - Parking transactions
- `WhatsAppActivityLog` - WhatsApp message logs

## 📱 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Locations
- `GET /api/locations` - Get all locations
- `POST /api/locations` - Create location (Admin)
- `PUT /api/locations/:id` - Update location (Admin)
- `DELETE /api/locations/:id` - Deactivate location (Admin)

### Drivers
- `GET /api/drivers` - Get all drivers
- `POST /api/drivers` - Create driver (Admin)
- `PUT /api/drivers/:id` - Update driver
- `DELETE /api/drivers/:id` - Deactivate driver (Admin)

### Slots
- `GET /api/slots` - Get all slots
- `POST /api/slots` - Create slot (Admin)
- `PUT /api/slots/:id` - Update slot status
- `DELETE /api/slots/:id` - Delete slot (Admin)

### Transactions
- `GET /api/transactions` - Get all transactions
- `GET /api/transactions/active` - Get active transactions
- `POST /api/transactions/checkin` - Check-in vehicle
- `POST /api/transactions/:id/checkout` - Check-out vehicle

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/recent-transactions` - Get recent transactions

### Payments
- `GET /api/payments/report` - Get payment report
- `GET /api/payments/transaction/:id` - Get payment details

### WhatsApp
- `GET /api/whatsapp/logs` - Get WhatsApp logs
- `POST /api/whatsapp/logs` - Create WhatsApp log
- `GET /api/whatsapp/return-requests` - Get return requests

## 🎯 Usage Flow

1. **Admin Setup:**
   - Login to admin web app
   - Create parking locations
   - Add parking slots for each location
   - Create driver accounts

2. **Driver Operations:**
   - Driver logs in via mobile app
   - Driver checks in vehicles at parking locations
   - Driver manages active parking
   - Driver checks out vehicles

3. **Admin Monitoring:**
   - View dashboard statistics
   - Monitor active parking
   - View transaction history
   - Generate reports
   - Manage payments

## 📝 Notes

- All API endpoints require JWT authentication (except login)
- Location selection filters dashboard and transaction data
- Payment calculation: First hour free, then $2 per hour
- WhatsApp integration is prepared but requires external service setup
- The system supports multiple locations simultaneously

## 🔧 Configuration

### Backend Environment Variables (.env)
```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=valet_parking_db
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:5173
```

### Mobile App API Configuration
Edit `driver-app/lib/services/api_service.dart`:
- Update `baseUrl` for your platform
- Ensure backend CORS allows mobile app origin

## 📄 License

This project is created for educational purposes as a final-year engineering project.

## 👨‍💻 Development

Built with best practices:
- Clean code architecture
- RESTful API design
- Proper error handling
- Security best practices (JWT, bcrypt)
- Responsive UI design
- Scalable database schema

---

**Built for Final Year Engineering Project Viva** 🎓
