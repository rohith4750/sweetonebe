import pool from '../config/database';

async function migrateDistributionTable() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Running distribution table migration...');
    
    await client.query('BEGIN');

    // Add status column if it doesn't exist
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'distributionlog' AND column_name = 'status'
        ) THEN
          ALTER TABLE DistributionLog ADD COLUMN status VARCHAR(50) DEFAULT 'pending';
          UPDATE DistributionLog SET status = 'approved' WHERE status IS NULL;
        END IF;
      END $$;
    `);
    console.log('✅ Added status column');

    // Add approved_by column if it doesn't exist
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'distributionlog' AND column_name = 'approved_by'
        ) THEN
          ALTER TABLE DistributionLog 
          ADD COLUMN approved_by INTEGER REFERENCES Users(user_id) ON DELETE SET NULL;
        END IF;
      END $$;
    `);
    console.log('✅ Added approved_by column');

    // Add approved_at column if it doesn't exist
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'distributionlog' AND column_name = 'approved_at'
        ) THEN
          ALTER TABLE DistributionLog ADD COLUMN approved_at TIMESTAMP;
        END IF;
      END $$;
    `);
    console.log('✅ Added approved_at column');

    await client.query('COMMIT');
    console.log('✅ Migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

migrateDistributionTable()
  .then(() => {
    console.log('Migration completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });

