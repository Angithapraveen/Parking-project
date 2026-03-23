const { Pool } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: 'C:/Users/ashmi/OneDrive/Documents/Parking-project/backend/.env' });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function checkSlots() {
  try {
    console.log('--- Slots ---');
    const slots = await pool.query('SELECT * FROM ParkingSlotMaster ORDER BY SlotNumber');
    console.table(slots.rows.map(s => ({id: s.Id, number: s.SlotNumber})));
    await pool.end();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkSlots();
