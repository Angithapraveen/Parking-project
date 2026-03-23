# Valet Parking Management System - Admin Web Application

Vue 3 admin web application built with Vite, Pinia, and Axios.

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm run dev
   ```

3. **Build for Production**
   ```bash
   npm run build
   ```

4. **Preview Production Build**
   ```bash
   npm run preview
   ```

## Default Login Credentials

- **Email:** admin@valetparking.com
- **Password:** admin123

## Features

- **Dashboard** - Overview of active drivers, occupied/available slots, and customer count
- **Location Management** - Add/edit parking locations (hotels, malls, restaurants)
- **Driver Management** - Add/edit drivers and manage their status
- **Parking Slot Management** - Manage parking slots per location
- **Active Parking** - View and manage currently parked vehicles
- **History & Reports** - View parking history with filters
- **Payments** - View payment reports and summaries
- **WhatsApp Logs** - View WhatsApp activity logs and return requests
- **Profile** - View admin profile and logout

## Project Structure

```
admin-web/
├── src/
│   ├── views/          # Page components
│   ├── layouts/        # Layout components
│   ├── stores/         # Pinia stores
│   ├── services/       # API services
│   ├── router/         # Vue Router configuration
│   └── style.css       # Global styles
├── index.html
├── vite.config.js
└── package.json
```

## API Integration

The app communicates with the backend API running on `http://localhost:3000`. The Vite proxy is configured to forward `/api` requests to the backend.
