/**
 * Migration script to add customer_phone and customer_location columns to Orders table
 * Run this once to add the new columns to your database
 */

import pool, { query } from '../config/database';
import dotenv from 'dotenv';

dotenv.config();

async function migrateOrdersTable() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Running Orders table migration...');
    
    await client.query('BEGIN');

    // Check if customer_phone column exists and add if not
    const phoneCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'Orders' AND column_name = 'customer_phone'
    `);

    if (phoneCheck.rows.length === 0) {
      await client.query(`
        ALTER TABLE Orders 
        ADD COLUMN customer_phone VARCHAR(255)
      `);
      console.log('✅ Added customer_phone column');
    } else {
      console.log('ℹ️ customer_phone column already exists');
    }

    // Check if customer_location column exists and add if not
    const locationCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'Orders' AND column_name = 'customer_location'
    `);

    if (locationCheck.rows.length === 0) {
      await client.query(`
        ALTER TABLE Orders 
        ADD COLUMN customer_location TEXT
      `);
      console.log('✅ Added customer_location column');
    } else {
      console.log('ℹ️ customer_location column already exists');
    }

    await client.query('COMMIT');
    console.log('✅ Orders table migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run migration if executed directly
if (require.main === module) {
  migrateOrdersTable()
    .then(() => {
      console.log('Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

export default migrateOrdersTable;

