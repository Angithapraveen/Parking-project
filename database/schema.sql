/**
 * Valet Parking Management System - Database Schema
 * PostgreSQL Database Schema Script
 * Run this script to create all tables and initial data
 */

-- Create RoleMaster table
CREATE TABLE IF NOT EXISTS RoleMaster (
    Id SERIAL PRIMARY KEY,
    Name VARCHAR(50) NOT NULL UNIQUE,
    Description TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create UserMaster table
CREATE TABLE IF NOT EXISTS UserMaster (
    Id SERIAL PRIMARY KEY,
    Username VARCHAR(100) NOT NULL UNIQUE,
    Email VARCHAR(255) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    FullName VARCHAR(255) NOT NULL,
    PhoneNumber VARCHAR(20),
    RoleId INTEGER NOT NULL REFERENCES RoleMaster(Id),
    IsActive BOOLEAN DEFAULT TRUE,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create ParkingLocationMaster table
CREATE TABLE IF NOT EXISTS ParkingLocationMaster (
    Id SERIAL PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Address TEXT NOT NULL,
    Latitude DECIMAL(10, 8),
    Longitude DECIMAL(11, 8),
    IsActive BOOLEAN DEFAULT TRUE,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create ParkingSlotMaster table
CREATE TABLE IF NOT EXISTS ParkingSlotMaster (
    Id SERIAL PRIMARY KEY,
    LocationId INTEGER NOT NULL REFERENCES ParkingLocationMaster(Id),
    SlotNumber VARCHAR(50) NOT NULL,
    Status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (Status IN ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(LocationId, SlotNumber)
);

-- Create VehicleMaster table
CREATE TABLE IF NOT EXISTS VehicleMaster (
    Id SERIAL PRIMARY KEY,
    VehicleNumber VARCHAR(50) NOT NULL UNIQUE,
    VehicleType VARCHAR(50),
    Color VARCHAR(50),
    Brand VARCHAR(100),
    Model VARCHAR(100),
    CustomerPhone VARCHAR(20) NOT NULL,
    CustomerName VARCHAR(255),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create ParkingTransaction table
CREATE TABLE IF NOT EXISTS ParkingTransaction (
    Id SERIAL PRIMARY KEY,
    VehicleId INTEGER NOT NULL REFERENCES VehicleMaster(Id),
    DriverId INTEGER NOT NULL REFERENCES UserMaster(Id),
    SlotId INTEGER NOT NULL REFERENCES ParkingSlotMaster(Id),
    CheckInTime TIMESTAMP NOT NULL,
    CheckOutTime TIMESTAMP,
    Status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (Status IN ('ACTIVE', 'COMPLETED', 'CANCELLED')),
    ReturnRequested BOOLEAN DEFAULT FALSE,
    ReturnRequestedAt TIMESTAMP,
    Notes TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create WhatsAppActivityLog table
CREATE TABLE IF NOT EXISTS WhatsAppActivityLog (
    LogId SERIAL PRIMARY KEY,
    PhoneNumber VARCHAR(20) NOT NULL,
    MessageType VARCHAR(20) NOT NULL CHECK (MessageType IN ('INCOMING', 'OUTGOING')),
    MessageText TEXT NOT NULL,
    ParkingRecordId INTEGER REFERENCES ParkingTransaction(Id),
    Status VARCHAR(20) NOT NULL CHECK (Status IN ('SENT', 'DELIVERED', 'FAILED')),
    CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_role ON UserMaster(RoleId);
CREATE INDEX IF NOT EXISTS idx_user_email ON UserMaster(Email);
CREATE INDEX IF NOT EXISTS idx_slot_location ON ParkingSlotMaster(LocationId);
CREATE INDEX IF NOT EXISTS idx_transaction_vehicle ON ParkingTransaction(VehicleId);
CREATE INDEX IF NOT EXISTS idx_transaction_driver ON ParkingTransaction(DriverId);
CREATE INDEX IF NOT EXISTS idx_transaction_slot ON ParkingTransaction(SlotId);
CREATE INDEX IF NOT EXISTS idx_transaction_status ON ParkingTransaction(Status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_phone ON WhatsAppActivityLog(PhoneNumber);
CREATE INDEX IF NOT EXISTS idx_whatsapp_record ON WhatsAppActivityLog(ParkingRecordId);

-- Insert default roles
INSERT INTO RoleMaster (Name, Description) 
VALUES ('ADMIN', 'System Administrator')
ON CONFLICT (Name) DO NOTHING;

INSERT INTO RoleMaster (Name, Description) 
VALUES ('DRIVER', 'Valet Driver')
ON CONFLICT (Name) DO NOTHING;

-- Note: Default admin user will be created by the migration script
-- Default credentials: admin@valetparking.com / admin123
