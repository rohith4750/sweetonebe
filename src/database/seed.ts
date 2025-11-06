import { query } from '../config/database';
import bcrypt from 'bcrypt';

const hashedPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 10);
};

async function cleanDatabase() {
  console.log('🧹 Cleaning database...');
  
  try {
    // Delete in order to respect foreign key constraints
    // Child tables first, then parent tables
    
    await query('DELETE FROM OrderItems');
    console.log('   ✅ Cleared OrderItems');
    
    await query('DELETE FROM Orders');
    console.log('   ✅ Cleared Orders');
    
    await query('DELETE FROM ReturnsLog');
    console.log('   ✅ Cleared ReturnsLog');
    
    await query('DELETE FROM BranchSweetsStock');
    console.log('   ✅ Cleared BranchSweetsStock');
    
    await query('DELETE FROM DistributionLog');
    console.log('   ✅ Cleared DistributionLog');
    
    await query('DELETE FROM ProductionLog');
    console.log('   ✅ Cleared ProductionLog');
    
    await query('DELETE FROM Recipes');
    console.log('   ✅ Cleared Recipes');
    
    await query('DELETE FROM FinishedGoods');
    console.log('   ✅ Cleared FinishedGoods');
    
    await query('DELETE FROM RawMaterials');
    console.log('   ✅ Cleared RawMaterials');
    
    await query('DELETE FROM Users');
    console.log('   ✅ Cleared Users');
    
    await query('DELETE FROM Branches');
    console.log('   ✅ Cleared Branches');
    
    console.log('✅ Database cleaned successfully!\n');
  } catch (error) {
    console.error('❌ Error cleaning database:', error);
    throw error;
  }
}

async function seed() {
  console.log('Seeding database...\n');

  try {
    // Create branch (or get existing) - needed for branch_admin and user roles
    let branch1Id: number;

    const existingBranch1 = await query(
      'SELECT branch_id FROM Branches WHERE name = $1',
      ['Main Branch']
    );

    if (existingBranch1.rows.length > 0) {
      branch1Id = existingBranch1.rows[0].branch_id;
      console.log('⚠️  Main Branch already exists');
    } else {
      const branch1Result = await query(
        `INSERT INTO Branches (name, address, phone) 
         VALUES ($1, $2, $3) 
         RETURNING branch_id`,
        ['Main Branch', '123 Main Street, City', '+1234567890']
      );
      branch1Id = branch1Result.rows[0].branch_id;
      console.log('✅ Created Main Branch');
    }

    // Create users for all roles
    const password = await hashedPassword('password123');

    // Helper function to create user if not exists
    const createUserIfNotExists = async (
      name: string,
      email: string,
      password: string,
      role: string,
      branchId?: number
    ) => {
      const existingUser = await query(
        'SELECT user_id FROM Users WHERE email = $1',
        [email]
      );

      if (existingUser.rows.length === 0) {
        if (branchId) {
          await query(
            `INSERT INTO Users (name, email, password, role, branch_id, status) 
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [name, email, password, role, branchId, 'active']
          );
        } else {
          await query(
            `INSERT INTO Users (name, email, password, role, status) 
             VALUES ($1, $2, $3, $4, $5)`,
            [name, email, password, role, 'active']
          );
        }
        console.log(`✅ Created user: ${name} (${email})`);
      } else {
        console.log(`⚠️  User already exists: ${email}`);
      }
    };

    // Create Super Admin
    await createUserIfNotExists(
      'Super Admin',
      'superadmin@test.com',
      password,
      'super_admin'
    );

    // Create Kitchen Admin
    await createUserIfNotExists(
      'Kitchen Admin',
      'kitchen@test.com',
      password,
      'kitchen_admin'
    );

    // Create Branch Admin (assigned to Main Branch)
    await createUserIfNotExists(
      'Branch Admin',
      'branchadmin@test.com',
      password,
      'branch_admin',
      branch1Id
    );

    // Create Regular User (assigned to Main Branch)
    await createUserIfNotExists(
      'Regular User',
      'user@test.com',
      password,
      'user',
      branch1Id
    );

    // Create Transport Admin
    await createUserIfNotExists(
      'Transport Admin',
      'transport@test.com',
      password,
      'transport_admin'
    );

    console.log('\n✅ Database seeded successfully!\n');
    console.log('📋 Login Credentials for All Roles:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('👑 Super Admin:');
    console.log('   Email: superadmin@test.com');
    console.log('   Password: password123\n');
    console.log('👨‍🍳 Kitchen Admin:');
    console.log('   Email: kitchen@test.com');
    console.log('   Password: password123\n');
    console.log('🏢 Branch Admin:');
    console.log('   Email: branchadmin@test.com');
    console.log('   Password: password123\n');
    console.log('👤 Regular User:');
    console.log('   Email: user@test.com');
    console.log('   Password: password123\n');
    console.log('🚚 Transport Admin:');
    console.log('   Email: transport@test.com');
    console.log('   Password: password123\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

async function main() {
  try {
    // Clean database first
    await cleanDatabase();
    
    // Then seed with credentials
    await seed();
    
    console.log('✅ Seed completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

main();


