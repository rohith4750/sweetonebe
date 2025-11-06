import pool from '../config/database';
import dotenv from 'dotenv';

dotenv.config();

async function migrateBranchesStatus() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Running Branches status column migration...');
    
    await client.query('BEGIN');

    // Check if status column exists and add if not
    const statusCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'Branches' AND column_name = 'status'
    `);

    if (statusCheck.rows.length === 0) {
      await client.query(`
        ALTER TABLE Branches 
        ADD COLUMN status VARCHAR(50) DEFAULT 'active'
      `);
      console.log('✅ Added status column to Branches table');
      
      // Update all existing branches to 'active' status
      await client.query(`
        UPDATE Branches 
        SET status = 'active' 
        WHERE status IS NULL
      `);
      console.log('✅ Set all existing branches to active status');
    } else {
      console.log('ℹ️ status column already exists in Branches table');
    }

    await client.query('COMMIT');
    console.log('✅ Branches status migration completed successfully!');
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
  migrateBranchesStatus()
    .then(() => {
      console.log('Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

export default migrateBranchesStatus;

