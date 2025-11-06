# Database Queries - All Tables

This document contains SQL queries to retrieve all records from each table in the database.

## 1. Users Table
```sql
SELECT 
  user_id,
  name,
  email,
  role,
  branch_id,
  status,
  created_at
FROM Users
ORDER BY user_id;
```

## 2. Branches Table
```sql
SELECT 
  branch_id,
  name,
  address,
  phone,
  email,
  created_at
FROM Branches
ORDER BY branch_id;
```

## 3. RawMaterials Table
```sql
SELECT 
  material_id,
  name,
  unit,
  current_stock,
  reorder_level,
  price_per_unit,
  last_updated
FROM RawMaterials
ORDER BY material_id;
```

## 4. FinishedGoods Table
```sql
SELECT 
  sweet_id,
  name,
  unit_price,
  current_stock,
  reorder_level,
  last_updated
FROM FinishedGoods
ORDER BY sweet_id;
```

## 5. Recipes Table
```sql
SELECT 
  recipe_id,
  sweet_id,
  material_id,
  quantity_required
FROM Recipes
ORDER BY recipe_id;
```

## 6. ProductionLog Table
```sql
SELECT 
  production_id,
  sweet_id,
  quantity_produced,
  production_date,
  created_by,
  wastage
FROM ProductionLog
ORDER BY production_date DESC, production_id DESC;
```

## 7. DistributionLog Table
```sql
SELECT 
  distribution_id,
  sweet_id,
  to_branch,
  quantity_sent,
  date,
  distributed_by,
  status,
  approved_by,
  approved_at
FROM DistributionLog
ORDER BY date DESC, distribution_id DESC;
```

## 8. BranchSweetsStock Table
```sql
SELECT 
  id,
  branch_id,
  sweet_id,
  current_stock,
  last_updated
FROM BranchSweetsStock
ORDER BY branch_id, sweet_id;
```

## 9. Orders Table
```sql
SELECT 
  order_id,
  branch_id,
  customer_name,
  customer_phone,
  customer_location,
  status,
  total_amount,
  created_by,
  created_at
FROM Orders
ORDER BY created_at DESC, order_id DESC;
```

## 10. OrderItems Table
```sql
SELECT 
  item_id,
  order_id,
  sweet_id,
  quantity,
  unit_price,
  total
FROM OrderItems
ORDER BY order_id, item_id;
```

## 11. ReturnsLog Table
```sql
SELECT 
  return_id,
  branch_id,
  sweet_id,
  quantity,
  reason,
  date
FROM ReturnsLog
ORDER BY date DESC, return_id DESC;
```

---

## Detailed Queries with Joins

### Users with Branch Information
```sql
SELECT 
  u.user_id,
  u.name,
  u.email,
  u.role,
  u.status,
  u.created_at,
  b.branch_id,
  b.name as branch_name,
  b.address as branch_address
FROM Users u
LEFT JOIN Branches b ON u.branch_id = b.branch_id
ORDER BY u.user_id;
```

### Distribution Logs with Full Details
```sql
SELECT 
  dl.distribution_id,
  dl.quantity_sent,
  dl.date,
  dl.status,
  dl.approved_at,
  fg.sweet_id,
  fg.name as sweet_name,
  fg.unit_price,
  b.branch_id,
  b.name as branch_name,
  b.address as branch_address,
  u1.name as distributed_by_name,
  u1.email as distributed_by_email,
  u2.name as approved_by_name,
  u2.email as approved_by_email
FROM DistributionLog dl
JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
JOIN Branches b ON dl.to_branch = b.branch_id
JOIN Users u1 ON dl.distributed_by = u1.user_id
LEFT JOIN Users u2 ON dl.approved_by = u2.user_id
ORDER BY dl.date DESC;
```

### Orders with Items and Branch Details
```sql
SELECT 
  o.order_id,
  o.customer_name,
  o.customer_phone,
  o.customer_location,
  o.status,
  o.total_amount,
  o.created_at,
  b.name as branch_name,
  b.address as branch_address,
  u.name as created_by_name,
  oi.item_id,
  oi.sweet_id,
  fg.name as sweet_name,
  oi.quantity,
  oi.unit_price,
  oi.total
FROM Orders o
JOIN Branches b ON o.branch_id = b.branch_id
JOIN Users u ON o.created_by = u.user_id
LEFT JOIN OrderItems oi ON o.order_id = oi.order_id
LEFT JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
ORDER BY o.created_at DESC, o.order_id DESC;
```

### Production Logs with Product and User Details
```sql
SELECT 
  pl.production_id,
  pl.quantity_produced,
  pl.production_date,
  pl.wastage,
  fg.sweet_id,
  fg.name as sweet_name,
  fg.unit_price,
  u.user_id,
  u.name as created_by_name,
  u.email as created_by_email
FROM ProductionLog pl
JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
JOIN Users u ON pl.created_by = u.user_id
ORDER BY pl.production_date DESC;
```

### Branch Stock with Product and Branch Details
```sql
SELECT 
  bss.id,
  bss.current_stock,
  bss.last_updated,
  b.branch_id,
  b.name as branch_name,
  b.address as branch_address,
  fg.sweet_id,
  fg.name as sweet_name,
  fg.unit_price
FROM BranchSweetsStock bss
JOIN Branches b ON bss.branch_id = b.branch_id
JOIN FinishedGoods fg ON bss.sweet_id = fg.sweet_id
ORDER BY b.name, fg.name;
```

### Recipes with Product and Material Details
```sql
SELECT 
  r.recipe_id,
  r.quantity_required,
  fg.sweet_id,
  fg.name as sweet_name,
  fg.unit_price,
  rm.material_id,
  rm.name as material_name,
  rm.unit,
  rm.price_per_unit
FROM Recipes r
JOIN FinishedGoods fg ON r.sweet_id = fg.sweet_id
JOIN RawMaterials rm ON r.material_id = rm.material_id
ORDER BY fg.name, rm.name;
```

### Returns Log with Full Details
```sql
SELECT 
  rl.return_id,
  rl.quantity,
  rl.reason,
  rl.date,
  b.branch_id,
  b.name as branch_name,
  b.address as branch_address,
  fg.sweet_id,
  fg.name as sweet_name,
  fg.unit_price
FROM ReturnsLog rl
JOIN Branches b ON rl.branch_id = b.branch_id
JOIN FinishedGoods fg ON rl.sweet_id = fg.sweet_id
ORDER BY rl.date DESC;
```

---

## Count Queries

### Count all records in each table
```sql
SELECT 'Users' as table_name, COUNT(*) as total_records FROM Users
UNION ALL
SELECT 'Branches', COUNT(*) FROM Branches
UNION ALL
SELECT 'RawMaterials', COUNT(*) FROM RawMaterials
UNION ALL
SELECT 'FinishedGoods', COUNT(*) FROM FinishedGoods
UNION ALL
SELECT 'Recipes', COUNT(*) FROM Recipes
UNION ALL
SELECT 'ProductionLog', COUNT(*) FROM ProductionLog
UNION ALL
SELECT 'DistributionLog', COUNT(*) FROM DistributionLog
UNION ALL
SELECT 'BranchSweetsStock', COUNT(*) FROM BranchSweetsStock
UNION ALL
SELECT 'Orders', COUNT(*) FROM Orders
UNION ALL
SELECT 'OrderItems', COUNT(*) FROM OrderItems
UNION ALL
SELECT 'ReturnsLog', COUNT(*) FROM ReturnsLog
ORDER BY table_name;
```

