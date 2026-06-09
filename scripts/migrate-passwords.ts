import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

// Load env variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), override: true });

async function run() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }

  const pool = new Pool({
    connectionString,
    ssl: process.env.DB_ALLOW_SELF_SIGNED === 'true' ? { rejectUnauthorized: false } : undefined,
  });

  try {
    // Check if column 'mqttPassword' exists in 'devices' table (PostgreSQL column names are stored in lowercase)
    const colCheck = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'devices' AND column_name = 'mqttpassword';
    `);

    if (colCheck.rows.length === 0) {
      console.log("Column 'mqttPassword' does not exist in 'devices' table. No migration needed.");
      return;
    }

    // Select all devices
    const res = await pool.query("SELECT id, mqttpassword FROM devices");
    console.log(`Found ${res.rows.length} devices to migrate.`);

    for (const row of res.rows) {
      const id = row.id;
      const plainPassword = row.mqttpassword;

      if (!plainPassword) {
        continue;
      }

      // Check if it's already a bcrypt hash (starts with $2a$ or $2b$)
      if (plainPassword.startsWith('$2a$') || plainPassword.startsWith('$2b$')) {
        console.log(`Device ${id} password is already hashed. Skipping.`);
        continue;
      }

      console.log(`Hashing password for device ${id}...`);
      const hash = bcrypt.hashSync(plainPassword, 10);

      await pool.query("UPDATE devices SET mqttpassword = $1 WHERE id = $2", [hash, id]);
    }

    console.log("Migration completed successfully.");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
