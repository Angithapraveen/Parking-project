/**
 * Database Migration Script
 * Creates all tables and initial data
 */

require('dotenv').config();
const { pool } = require('../config/database');
const bcrypt = require('bcrypt');

async function migrate() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    console.log('🔄 Starting database migration...');

    // Create RoleMaster table
    console.log('Creating RoleMaster table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS RoleMaster (
        Id SERIAL PRIMARY KEY,
        Name VARCHAR(50) NOT NULL UNIQUE,
        Description TEXT,
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create UserMaster table
    console.log('Creating UserMaster table...');
    await client.query(`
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
      )
    `);

    // Create ParkingLocationMaster table
    console.log('Creating ParkingLocationMaster table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS ParkingLocationMaster (
        Id SERIAL PRIMARY KEY,
        Name VARCHAR(255) NOT NULL,
        Address TEXT NOT NULL,
        Latitude DECIMAL(10, 8),
        Longitude DECIMAL(11, 8),
        IsActive BOOLEAN DEFAULT TRUE,
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create ParkingSlotMaster table
    console.log('Creating ParkingSlotMaster table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS ParkingSlotMaster (
        Id SERIAL PRIMARY KEY,
        LocationId INTEGER NOT NULL REFERENCES ParkingLocationMaster(Id),
        SlotNumber VARCHAR(50) NOT NULL,
        Status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (Status IN ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE')),
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(LocationId, SlotNumber)
      )
    `);

    // Create VehicleMaster table
    console.log('Creating VehicleMaster table...');
    await client.query(`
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
      )
    `);

    // Create ParkingTransaction table
    console.log('Creating ParkingTransaction table...');
    await client.query(`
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
      )
    `);

    // Create WhatsAppActivityLog table
    console.log('Creating WhatsAppActivityLog table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS WhatsAppActivityLog (
        LogId SERIAL PRIMARY KEY,
        PhoneNumber VARCHAR(20) NOT NULL,
        MessageType VARCHAR(20) NOT NULL CHECK (MessageType IN ('INCOMING', 'OUTGOING')),
        MessageText TEXT NOT NULL,
        ParkingRecordId INTEGER REFERENCES ParkingTransaction(Id),
        Status VARCHAR(20) NOT NULL CHECK (Status IN ('SENT', 'DELIVERED', 'FAILED')),
        CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for better performance
    console.log('Creating indexes...');
    await client.query('CREATE INDEX IF NOT EXISTS idx_user_role ON UserMaster(RoleId)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_user_email ON UserMaster(Email)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_slot_location ON ParkingSlotMaster(LocationId)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_transaction_vehicle ON ParkingTransaction(VehicleId)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_transaction_driver ON ParkingTransaction(DriverId)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_transaction_slot ON ParkingTransaction(SlotId)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_transaction_status ON ParkingTransaction(Status)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_whatsapp_phone ON WhatsAppActivityLog(PhoneNumber)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_whatsapp_record ON WhatsAppActivityLog(ParkingRecordId)');

    // Insert default roles
    console.log('Inserting default roles...');
    await client.query(`
      INSERT INTO RoleMaster (Name, Description) 
      VALUES ('ADMIN', 'System Administrator')
      ON CONFLICT (Name) DO NOTHING
    `);
    await client.query(`
      INSERT INTO RoleMaster (Name, Description) 
      VALUES ('DRIVER', 'Valet Driver')
      ON CONFLICT (Name) DO NOTHING
    `);

    // Create default admin user (password: admin123)
    console.log('Creating default admin user...');
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const adminRoleResult = await client.query("SELECT Id FROM RoleMaster WHERE Name = 'ADMIN'");
    const adminRoleId = adminRoleResult.rows[0].Id;

    await client.query(`
      INSERT INTO UserMaster (Username, Email, PasswordHash, FullName, RoleId, IsActive)
      VALUES ('admin', 'admin@valetparking.com', $1, 'System Administrator', $2, true)
      ON CONFLICT (Email) DO NOTHING
    `, [adminPasswordHash, adminRoleId]);

    await client.query('COMMIT');
    console.log('✅ Database migration completed successfully!');
    console.log('\n📝 Default Admin Credentials:');
    console.log('   Email: admin@valetparking.com');
    console.log('   Password: admin123');
    console.log('\n⚠️  Please change the default password after first login!');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run migration
migrate()
  .then(() => {
    console.log('\n✨ Migration script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration script failed:', error);
    process.exit(1);
  });
