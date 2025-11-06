import pool from '../config/database';
import dotenv from 'dotenv';

dotenv.config();

async function migrateUsersPhone() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Running Users phone column migration...');
    
    await client.query('BEGIN');

    // Check if phone column exists and add if not
    const phoneCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'Users' AND column_name = 'phone'
    `);

    if (phoneCheck.rows.length === 0) {
      await client.query(`
        ALTER TABLE Users 
        ADD COLUMN phone VARCHAR(50)
      `);
      console.log('✅ Added phone column to Users table');
    } else {
      console.log('ℹ️ phone column already exists in Users table');
    }

    await client.query('COMMIT');
    console.log('✅ Users phone migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run migration if executed directly
if (require.main === module) {
  migrateUsersPhone()
    .then(() => {
      console.log('Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

export default migrateUsersPhone;

