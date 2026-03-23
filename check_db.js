const { Pool } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, 'backend', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function checkDb() {
  try {
    console.log('--- Roles ---');
    const roles = await pool.query('SELECT * FROM RoleMaster');
    console.table(roles.rows);

    console.log('\n--- Drivers ---');
    const drivers = await pool.query(`
      SELECT u.Id, u.Email, u.FullName, u.RoleId, r.Name as RoleName 
      FROM UserMaster u 
      JOIN RoleMaster r ON u.RoleId = r.Id 
      WHERE r.Name ILIKE '%DRIVER%' OR r.Name ILIKE '%VALET%'
    `);
    console.table(drivers.rows);

    await pool.end();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkDb();
