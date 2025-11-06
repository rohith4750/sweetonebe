import pool from '../config/database';

const createTables = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Create Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS Users (
        user_id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        branch_id INTEGER,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Branches table
    await client.query(`
      CREATE TABLE IF NOT EXISTS Branches (
        branch_id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        address TEXT NOT NULL,
        phone VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create RawMaterials table
    await client.query(`
      CREATE TABLE IF NOT EXISTS RawMaterials (
        material_id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        unit VARCHAR(50) NOT NULL,
        current_stock DECIMAL(10, 2) NOT NULL,
        reorder_level DECIMAL(10, 2) NOT NULL,
        price_per_unit DECIMAL(10, 2) NOT NULL,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create FinishedGoods table
    await client.query(`
      CREATE TABLE IF NOT EXISTS FinishedGoods (
        sweet_id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        current_stock DECIMAL(10, 2) NOT NULL,
        reorder_level DECIMAL(10, 2) NOT NULL,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Recipes table
    await client.query(`
      CREATE TABLE IF NOT EXISTS Recipes (
        recipe_id SERIAL PRIMARY KEY,
        sweet_id INTEGER NOT NULL REFERENCES FinishedGoods(sweet_id) ON DELETE CASCADE,
        material_id INTEGER NOT NULL REFERENCES RawMaterials(material_id) ON DELETE CASCADE,
        quantity_required DECIMAL(10, 2) NOT NULL,
        UNIQUE(sweet_id, material_id)
      )
    `);

    // Create ProductionLog table
    await client.query(`
      CREATE TABLE IF NOT EXISTS ProductionLog (
        production_id SERIAL PRIMARY KEY,
        sweet_id INTEGER NOT NULL REFERENCES FinishedGoods(sweet_id) ON DELETE CASCADE,
        quantity_produced DECIMAL(10, 2) NOT NULL,
        production_date TIMESTAMP NOT NULL,
        created_by INTEGER NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
        wastage DECIMAL(10, 2)
      )
    `);

    // Create DistributionLog table
    await client.query(`
      CREATE TABLE IF NOT EXISTS DistributionLog (
        distribution_id SERIAL PRIMARY KEY,
        sweet_id INTEGER NOT NULL REFERENCES FinishedGoods(sweet_id) ON DELETE CASCADE,
        to_branch INTEGER NOT NULL REFERENCES Branches(branch_id) ON DELETE CASCADE,
        quantity_sent DECIMAL(10, 2) NOT NULL,
        date TIMESTAMP NOT NULL,
        distributed_by INTEGER NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
        status VARCHAR(50) DEFAULT 'pending',
        approved_by INTEGER REFERENCES Users(user_id) ON DELETE SET NULL,
        approved_at TIMESTAMP
      )
    `);
    
    // Add status and approval columns if table exists without them (migration)
    try {
      await client.query(`
        ALTER TABLE DistributionLog 
        ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'pending'
      `);
      await client.query(`
        ALTER TABLE DistributionLog 
        ADD COLUMN IF NOT EXISTS approved_by INTEGER REFERENCES Users(user_id) ON DELETE SET NULL
      `);
      await client.query(`
        ALTER TABLE DistributionLog 
        ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP
      `);
    } catch (error) {
      // Columns might already exist, ignore
      console.log('Migration note: Some columns may already exist');
    }

    // Create BranchSweetsStock table
    await client.query(`
      CREATE TABLE IF NOT EXISTS BranchSweetsStock (
        id SERIAL PRIMARY KEY,
        branch_id INTEGER NOT NULL REFERENCES Branches(branch_id) ON DELETE CASCADE,
        sweet_id INTEGER NOT NULL REFERENCES FinishedGoods(sweet_id) ON DELETE CASCADE,
        current_stock DECIMAL(10, 2) NOT NULL,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(branch_id, sweet_id)
      )
    `);

    // Create Orders table
    await client.query(`
      CREATE TABLE IF NOT EXISTS Orders (
        order_id SERIAL PRIMARY KEY,
        branch_id INTEGER NOT NULL REFERENCES Branches(branch_id) ON DELETE CASCADE,
        customer_name VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL,
        created_by INTEGER NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create OrderItems table
    await client.query(`
      CREATE TABLE IF NOT EXISTS OrderItems (
        item_id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES Orders(order_id) ON DELETE CASCADE,
        sweet_id INTEGER NOT NULL REFERENCES FinishedGoods(sweet_id) ON DELETE CASCADE,
        quantity DECIMAL(10, 2) NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        total DECIMAL(10, 2) NOT NULL
      )
    `);

    // Create ReturnsLog table
    await client.query(`
      CREATE TABLE IF NOT EXISTS ReturnsLog (
        return_id SERIAL PRIMARY KEY,
        branch_id INTEGER NOT NULL REFERENCES Branches(branch_id) ON DELETE CASCADE,
        sweet_id INTEGER NOT NULL REFERENCES FinishedGoods(sweet_id) ON DELETE CASCADE,
        quantity DECIMAL(10, 2) NOT NULL,
        reason TEXT NOT NULL,
        date TIMESTAMP NOT NULL
      )
    `);

    // Add foreign key constraint for Users.branch_id
    await client.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'users_branch_id_fkey'
        ) THEN
          ALTER TABLE Users
          ADD CONSTRAINT users_branch_id_fkey
          FOREIGN KEY (branch_id) REFERENCES Branches(branch_id) ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    // Create indexes for better performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_email ON Users(email)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_role ON Users(role)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_production_date ON ProductionLog(production_date)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_distribution_date ON DistributionLog(date)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_orders_created_at ON Orders(created_at)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_branch_stock ON BranchSweetsStock(branch_id, sweet_id)`);

    await client.query('COMMIT');
    console.log('✅ Database tables created successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error creating tables:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Run setup
createTables()
  .then(() => {
    console.log('Database setup completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Database setup failed:', error);
    process.exit(1);
  });


