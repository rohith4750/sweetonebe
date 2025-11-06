import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create branches
  const branch1 = await prisma.branches.create({
    data: {
      name: 'Main Branch',
      address: '123 Main Street, City',
      phone: '+1234567890',
    },
  });

  const branch2 = await prisma.branches.create({
    data: {
      name: 'Downtown Branch',
      address: '456 Downtown Ave, City',
      phone: '+1234567891',
    },
  });

  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const superAdmin = await prisma.users.create({
    data: {
      name: 'Super Admin',
      email: 'superadmin@example.com',
      password: hashedPassword,
      role: 'super_admin',
      status: 'active',
    },
  });

  const kitchenAdmin = await prisma.users.create({
    data: {
      name: 'Kitchen Admin',
      email: 'kitchen@example.com',
      password: hashedPassword,
      role: 'kitchen_admin',
      status: 'active',
    },
  });

  const branchAdmin = await prisma.users.create({
    data: {
      name: 'Branch Admin',
      email: 'branchadmin@example.com',
      password: hashedPassword,
      role: 'branch_admin',
      branch_id: branch1.branch_id,
      status: 'active',
    },
  });

  // Create raw materials
  const flour = await prisma.rawMaterials.create({
    data: {
      name: 'Flour',
      unit: 'kg',
      current_stock: 1000,
      reorder_level: 100,
      price_per_unit: 50,
    },
  });

  const sugar = await prisma.rawMaterials.create({
    data: {
      name: 'Sugar',
      unit: 'kg',
      current_stock: 500,
      reorder_level: 50,
      price_per_unit: 60,
    },
  });

  const milk = await prisma.rawMaterials.create({
    data: {
      name: 'Milk',
      unit: 'liter',
      current_stock: 200,
      reorder_level: 20,
      price_per_unit: 80,
    },
  });

  // Create finished goods
  const sweet1 = await prisma.finishedGoods.create({
    data: {
      name: 'Gulab Jamun',
      unit_price: 5,
      current_stock: 100,
      reorder_level: 20,
    },
  });

  const sweet2 = await prisma.finishedGoods.create({
    data: {
      name: 'Rasgulla',
      unit_price: 4,
      current_stock: 150,
      reorder_level: 30,
    },
  });

  // Create recipes
  await prisma.recipes.create({
    data: {
      sweet_id: sweet1.sweet_id,
      material_id: flour.material_id,
      quantity_required: 0.5,
    },
  });

  await prisma.recipes.create({
    data: {
      sweet_id: sweet1.sweet_id,
      material_id: sugar.material_id,
      quantity_required: 0.3,
    },
  });

  await prisma.recipes.create({
    data: {
      sweet_id: sweet2.sweet_id,
      material_id: milk.material_id,
      quantity_required: 0.2,
    },
  });

  console.log('Database seeded successfully!');
  console.log('Default credentials:');
  console.log('Email: superadmin@example.com');
  console.log('Password: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

