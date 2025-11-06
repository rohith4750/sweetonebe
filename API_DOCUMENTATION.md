# API Documentation - Sweets Management System

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints (except `/api/auth/login`) require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## 1. Authentication

### 1.1 Login
**POST** `/api/auth/login`

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "user_id": 1,
    "name": "Admin User",
    "email": "admin@example.com",
    "role": "super_admin",
    "branch_id": null
  }
}
```

**Error Response (401):**
```json
{
  "error": "Invalid email or password"
}
```

---

## 2. Users Management

**Required Role:** `super_admin`

### 2.1 Get All Users
**GET** `/api/users`

**Response (200 OK):**
```json
[
  {
    "user_id": 1,
    "name": "Admin User",
    "email": "admin@example.com",
    "role": "super_admin",
    "branch_id": null,
    "status": "active",
    "created_at": "2024-01-01T00:00:00.000Z",
    "Branches": null
  },
  {
    "user_id": 2,
    "name": "Branch Manager",
    "email": "manager@example.com",
    "role": "branch_admin",
    "branch_id": 1,
    "status": "active",
    "created_at": "2024-01-01T00:00:00.000Z",
    "Branches": {
      "name": "Main Branch"
    }
  }
]
```

### 2.2 Create User
**POST** `/api/users`

**Request Body:**
```json
{
  "name": "New User",
  "email": "newuser@example.com",
  "password": "password123",
  "role": "user",
  "branch_id": 1
}
```

**Response (201 Created):**
```json
{
  "user_id": 3,
  "name": "New User",
  "email": "newuser@example.com",
  "role": "user",
  "branch_id": 1,
  "status": "active",
  "created_at": "2024-01-01T00:00:00.000Z"
}
```

**Error Response (400):**
```json
{
  "error": "Email already exists"
}
```

### 2.3 Update User
**PUT** `/api/users/:id`

**Request Body (all fields optional):**
```json
{
  "name": "Updated Name",
  "email": "updated@example.com",
  "role": "branch_admin",
  "branch_id": 2,
  "status": "inactive"
}
```

**Response (200 OK):**
```json
{
  "user_id": 3,
  "name": "Updated Name",
  "email": "updated@example.com",
  "role": "branch_admin",
  "branch_id": 2,
  "status": "inactive",
  "created_at": "2024-01-01T00:00:00.000Z"
}
```

### 2.4 Delete User
**DELETE** `/api/users/:id`

**Response (200 OK):**
```json
{
  "message": "User deleted successfully"
}
```

---

## 3. Raw Materials Management

**Required Role:** `super_admin`, `kitchen_admin`

### 3.1 Get All Raw Materials
**GET** `/api/raw-materials`

**Response (200 OK):**
```json
[
  {
    "material_id": 1,
    "name": "Sugar",
    "unit": "kg",
    "current_stock": 100.5,
    "reorder_level": 20.0,
    "price_per_unit": 50.0,
    "last_updated": "2024-01-01T00:00:00.000Z"
  }
]
```

### 3.2 Get Raw Material by ID
**GET** `/api/raw-materials/:id`

**Response (200 OK):**
```json
{
  "material_id": 1,
  "name": "Sugar",
  "unit": "kg",
  "current_stock": 100.5,
  "reorder_level": 20.0,
  "price_per_unit": 50.0,
  "last_updated": "2024-01-01T00:00:00.000Z",
  "Recipes": [
    {
      "recipe_id": 1,
      "sweet_id": 1,
      "material_id": 1,
      "quantity_required": 2.5,
      "FinishedGoods": {
        "sweet_id": 1,
        "name": "Gulab Jamun"
      }
    }
  ]
}
```

### 3.3 Create Raw Material
**POST** `/api/raw-materials`

**Request Body:**
```json
{
  "name": "Flour",
  "unit": "kg",
  "current_stock": 200.0,
  "reorder_level": 50.0,
  "price_per_unit": 30.0
}
```

**Response (201 Created):**
```json
{
  "material_id": 2,
  "name": "Flour",
  "unit": "kg",
  "current_stock": 200.0,
  "reorder_level": 50.0,
  "price_per_unit": 30.0,
  "last_updated": "2024-01-01T00:00:00.000Z"
}
```

### 3.4 Update Raw Material
**PUT** `/api/raw-materials/:id`

**Request Body (all fields optional):**
```json
{
  "name": "Premium Sugar",
  "current_stock": 150.0,
  "price_per_unit": 55.0
}
```

**Response (200 OK):** Returns updated raw material object

### 3.5 Delete Raw Material
**DELETE** `/api/raw-materials/:id`

**Response (200 OK):**
```json
{
  "message": "Raw material deleted successfully"
}
```

**Error Response (400):**
```json
{
  "error": "Cannot delete material that is used in recipes"
}
```

---

## 4. Recipes Management

**Required Role:** `super_admin`, `kitchen_admin`

### 4.1 Get All Recipes
**GET** `/api/recipes`

**Query Parameters:**
- `sweet_id` (optional): Filter by finished good ID

**Response (200 OK):**
```json
[
  {
    "recipe_id": 1,
    "sweet_id": 1,
    "material_id": 1,
    "quantity_required": 2.5,
    "FinishedGoods": {
      "sweet_id": 1,
      "name": "Gulab Jamun"
    },
    "RawMaterials": {
      "material_id": 1,
      "name": "Sugar",
      "unit": "kg"
    }
  }
]
```

### 4.2 Get Recipe by ID
**GET** `/api/recipes/:id`

**Response (200 OK):**
```json
{
  "recipe_id": 1,
  "sweet_id": 1,
  "material_id": 1,
  "quantity_required": 2.5,
  "FinishedGoods": {
    "sweet_id": 1,
    "name": "Gulab Jamun",
    "unit_price": 100.0,
    "current_stock": 50.0,
    "reorder_level": 20.0,
    "last_updated": "2024-01-01T00:00:00.000Z"
  },
  "RawMaterials": {
    "material_id": 1,
    "name": "Sugar",
    "unit": "kg",
    "current_stock": 100.5,
    "reorder_level": 20.0,
    "price_per_unit": 50.0,
    "last_updated": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4.3 Create Recipe
**POST** `/api/recipes`

**Request Body:**
```json
{
  "sweet_id": 1,
  "material_id": 1,
  "quantity_required": 2.5
}
```

**Response (201 Created):** Returns created recipe object

**Error Response (400):**
```json
{
  "error": "Recipe already exists for this sweet and material"
}
```

### 4.4 Update Recipe
**PUT** `/api/recipes/:id`

**Request Body:**
```json
{
  "quantity_required": 3.0
}
```

**Response (200 OK):** Returns updated recipe object

### 4.5 Delete Recipe
**DELETE** `/api/recipes/:id`

**Response (200 OK):**
```json
{
  "message": "Recipe deleted successfully"
}
```

---

## 5. Production Management

**Required Role:** `super_admin`, `kitchen_admin`

### 5.1 Get Production Logs
**GET** `/api/production`

**Query Parameters:**
- `start_date` (optional): Start date filter (ISO format)
- `end_date` (optional): End date filter (ISO format)
- `sweet_id` (optional): Filter by finished good ID

**Response (200 OK):**
```json
[
  {
    "production_id": 1,
    "sweet_id": 1,
    "quantity_produced": 100.0,
    "production_date": "2024-01-01T00:00:00.000Z",
    "created_by": 1,
    "wastage": 5.0,
    "FinishedGoods": {
      "sweet_id": 1,
      "name": "Gulab Jamun"
    },
    "Users": {
      "user_id": 1,
      "name": "Admin User",
      "email": "admin@example.com"
    }
  }
]
```

### 5.2 Create Production Log
**POST** `/api/production`

**Request Body:**
```json
{
  "sweet_id": 1,
  "quantity_produced": 100.0,
  "production_date": "2024-01-01T00:00:00.000Z",
  "wastage": 5.0
}
```

**Response (201 Created):**
```json
{
  "production_id": 1,
  "sweet_id": 1,
  "quantity_produced": 100.0,
  "production_date": "2024-01-01T00:00:00.000Z",
  "created_by": 1,
  "wastage": 5.0,
  "FinishedGoods": {
    "sweet_id": 1,
    "name": "Gulab Jamun"
  },
  "Users": {
    "name": "Admin User",
    "email": "admin@example.com"
  }
}
```

**Note:** This endpoint automatically:
- Updates finished goods stock (increases)
- Updates raw materials stock (decreases based on recipe)
- All operations are in a transaction

---

## 6. Finished Goods Management

**Required Role:** All authenticated users (view), `super_admin`, `kitchen_admin` (manage)

### 6.1 Get All Finished Goods
**GET** `/api/finished-goods`

**Response (200 OK):**
```json
[
  {
    "sweet_id": 1,
    "name": "Gulab Jamun",
    "unit_price": 100.0,
    "current_stock": 50.0,
    "reorder_level": 20.0,
    "last_updated": "2024-01-01T00:00:00.000Z"
  }
]
```

### 6.2 Get Finished Good by ID
**GET** `/api/finished-goods/:id`

**Response (200 OK):**
```json
{
  "sweet_id": 1,
  "name": "Gulab Jamun",
  "unit_price": 100.0,
  "current_stock": 50.0,
  "reorder_level": 20.0,
  "last_updated": "2024-01-01T00:00:00.000Z",
  "Recipes": [
    {
      "recipe_id": 1,
      "sweet_id": 1,
      "material_id": 1,
      "quantity_required": 2.5,
      "RawMaterials": {
        "material_id": 1,
        "name": "Sugar",
        "unit": "kg",
        "current_stock": 100.5,
        "reorder_level": 20.0,
        "price_per_unit": 50.0,
        "last_updated": "2024-01-01T00:00:00.000Z"
      }
    }
  ]
}
```

### 6.3 Create Finished Good
**POST** `/api/finished-goods`

**Required Role:** `super_admin`, `kitchen_admin`

**Request Body:**
```json
{
  "name": "Rasgulla",
  "unit_price": 80.0,
  "current_stock": 0.0,
  "reorder_level": 15.0
}
```

**Response (201 Created):** Returns created finished good object

### 6.4 Update Finished Good
**PUT** `/api/finished-goods/:id`

**Required Role:** `super_admin`, `kitchen_admin`

**Request Body (all fields optional):**
```json
{
  "name": "Premium Gulab Jamun",
  "unit_price": 120.0,
  "reorder_level": 25.0
}
```

**Response (200 OK):** Returns updated finished good object

### 6.5 Delete Finished Good
**DELETE** `/api/finished-goods/:id`

**Required Role:** `super_admin`, `kitchen_admin`

**Response (200 OK):**
```json
{
  "message": "Finished good deleted successfully"
}
```

**Error Response (400):**
```json
{
  "error": "Cannot delete finished good that is used in orders"
}
```

---

## 7. Distribution Management

**Required Role:** `super_admin`, `kitchen_admin`

### 7.1 Get Distribution Logs
**GET** `/api/distribution`

**Query Parameters:**
- `start_date` (optional): Start date filter (ISO format)
- `end_date` (optional): End date filter (ISO format)
- `branch_id` (optional): Filter by branch ID

**Response (200 OK):**
```json
[
  {
    "distribution_id": 1,
    "sweet_id": 1,
    "to_branch": 1,
    "quantity_sent": 50.0,
    "date": "2024-01-01T00:00:00.000Z",
    "distributed_by": 1,
    "FinishedGoods": {
      "sweet_id": 1,
      "name": "Gulab Jamun"
    },
    "Branches": {
      "branch_id": 1,
      "name": "Main Branch"
    },
    "Users": {
      "user_id": 1,
      "name": "Admin User",
      "email": "admin@example.com"
    }
  }
]
```

### 7.2 Create Distribution Log
**POST** `/api/distribution`

**Request Body:**
```json
{
  "sweet_id": 1,
  "to_branch": 1,
  "quantity_sent": 50.0,
  "date": "2024-01-01T00:00:00.000Z"
}
```

**Response (201 Created):**
```json
{
  "distribution_id": 1,
  "sweet_id": 1,
  "to_branch": 1,
  "quantity_sent": 50.0,
  "date": "2024-01-01T00:00:00.000Z",
  "distributed_by": 1,
  "FinishedGoods": {
    "sweet_id": 1,
    "name": "Gulab Jamun"
  },
  "Branches": {
    "branch_id": 1,
    "name": "Main Branch"
  },
  "Users": {
    "name": "Admin User",
    "email": "admin@example.com"
  }
}
```

**Error Response (400):**
```json
{
  "error": "Insufficient stock for distribution"
}
```

**Note:** This endpoint automatically:
- Updates finished goods stock (decreases)
- Updates or creates branch stock (increases)
- All operations are in a transaction

---

## 8. Branch Stock Management

**Required Role:** All authenticated users

### 8.1 Get Branch Stock
**GET** `/api/branch-stock`

**Query Parameters:**
- `branch_id` (optional): Filter by branch ID
  - Note: `branch_admin` and `user` roles automatically see their own branch stock

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "branch_id": 1,
    "sweet_id": 1,
    "current_stock": 50.0,
    "last_updated": "2024-01-01T00:00:00.000Z",
    "FinishedGoods": {
      "sweet_id": 1,
      "name": "Gulab Jamun",
      "unit_price": 100.0
    },
    "Branches": {
      "branch_id": 1,
      "name": "Main Branch"
    }
  }
]
```

---

## 9. Orders Management

**Required Role:** All authenticated users

### 9.1 Get Orders
**GET** `/api/orders`

**Query Parameters:**
- `branch_id` (optional): Filter by branch ID
- `status` (optional): Filter by status (`pending`, `completed`, `cancelled`)
- `start_date` (optional): Start date filter (ISO format)
- `end_date` (optional): End date filter (ISO format)

**Note:** `branch_admin` and `user` roles automatically see only their branch orders

**Response (200 OK):**
```json
[
  {
    "order_id": 1,
    "branch_id": 1,
    "customer_name": "John Doe",
    "status": "completed",
    "total_amount": 500.0,
    "created_by": 2,
    "created_at": "2024-01-01T00:00:00.000Z",
    "Branches": {
      "branch_id": 1,
      "name": "Main Branch"
    },
    "Users": {
      "user_id": 2,
      "name": "Branch Manager",
      "email": "manager@example.com"
    },
    "OrderItems": [
      {
        "item_id": 1,
        "order_id": 1,
        "sweet_id": 1,
        "quantity": 5.0,
        "unit_price": 100.0,
        "total": 500.0,
        "FinishedGoods": {
          "sweet_id": 1,
          "name": "Gulab Jamun"
        }
      }
    ]
  }
]
```

### 9.2 Get Order by ID
**GET** `/api/orders/:id`

**Response (200 OK):** Returns order object with items (same structure as above)

### 9.3 Create Order
**POST** `/api/orders`

**Request Body:**
```json
{
  "branch_id": 1,
  "customer_name": "John Doe",
  "status": "pending",
  "items": [
    {
      "sweet_id": 1,
      "quantity": 5.0
    },
    {
      "sweet_id": 2,
      "quantity": 3.0
    }
  ]
}
```

**Note:** `branch_id` is automatically set from user's branch for `branch_admin` and `user` roles

**Response (201 Created):**
```json
{
  "order_id": 1,
  "branch_id": 1,
  "customer_name": "John Doe",
  "status": "pending",
  "total_amount": 500.0,
  "created_by": 2,
  "created_at": "2024-01-01T00:00:00.000Z",
  "Branches": {
    "branch_id": 1,
    "name": "Main Branch"
  },
  "Users": {
    "user_id": 2,
    "name": "Branch Manager",
    "email": "manager@example.com"
  },
  "OrderItems": [
    {
      "item_id": 1,
      "order_id": 1,
      "sweet_id": 1,
      "quantity": 5.0,
      "unit_price": 100.0,
      "total": 500.0,
      "FinishedGoods": {
        "sweet_id": 1,
        "name": "Gulab Jamun",
        "unit_price": 100.0,
        "current_stock": 45.0,
        "reorder_level": 20.0,
        "last_updated": "2024-01-01T00:00:00.000Z"
      }
    }
  ]
}
```

**Error Response (400):**
```json
{
  "error": "Insufficient stock for Gulab Jamun"
}
```

**Note:** This endpoint automatically:
- Validates stock availability
- Calculates total amount
- Updates branch stock (decreases)
- All operations are in a transaction

### 9.4 Update Order
**PUT** `/api/orders/:id`

**Request Body:**
```json
{
  "status": "completed"
}
```

**Response (200 OK):** Returns updated order object with items

### 9.5 Delete Order
**DELETE** `/api/orders/:id`

**Response (200 OK):**
```json
{
  "message": "Order deleted successfully"
}
```

**Error Response (400):**
```json
{
  "error": "Only pending orders can be deleted"
}
```

---

## 10. Returns Management

**Required Role:** `super_admin`, `kitchen_admin`, `branch_admin`

### 10.1 Get Returns
**GET** `/api/returns`

**Query Parameters:**
- `branch_id` (optional): Filter by branch ID
- `start_date` (optional): Start date filter (ISO format)
- `end_date` (optional): End date filter (ISO format)

**Response (200 OK):**
```json
[
  {
    "return_id": 1,
    "branch_id": 1,
    "sweet_id": 1,
    "quantity": 5.0,
    "reason": "Damaged goods",
    "date": "2024-01-01T00:00:00.000Z",
    "FinishedGoods": {
      "sweet_id": 1,
      "name": "Gulab Jamun"
    },
    "Branches": {
      "branch_id": 1,
      "name": "Main Branch"
    }
  }
]
```

### 10.2 Create Return
**POST** `/api/returns`

**Request Body:**
```json
{
  "branch_id": 1,
  "sweet_id": 1,
  "quantity": 5.0,
  "reason": "Damaged goods",
  "date": "2024-01-01T00:00:00.000Z"
}
```

**Note:** `branch_id` is automatically set from user's branch for `branch_admin` role

**Response (201 Created):**
```json
{
  "return_id": 1,
  "branch_id": 1,
  "sweet_id": 1,
  "quantity": 5.0,
  "reason": "Damaged goods",
  "date": "2024-01-01T00:00:00.000Z",
  "FinishedGoods": {
    "sweet_id": 1,
    "name": "Gulab Jamun"
  },
  "Branches": {
    "branch_id": 1,
    "name": "Main Branch"
  }
}
```

**Error Response (400):**
```json
{
  "error": "Insufficient stock for return"
}
```

**Note:** This endpoint automatically:
- Updates branch stock (decreases)
- Updates finished goods stock (increases - returned to main stock)
- All operations are in a transaction

---

## 11. Reports

**Required Role:** `super_admin`, `kitchen_admin`

### 11.1 Daily Production Summary
**GET** `/api/reports/daily-production`

**Query Parameters:**
- `date` (optional): Date in ISO format (defaults to today)

**Response (200 OK):**
```json
{
  "date": "2024-01-01",
  "summary": [
    {
      "sweet_name": "Gulab Jamun",
      "quantity_produced": 150.0,
      "wastage": 10.0,
      "count": 3
    }
  ],
  "total_productions": 3
}
```

### 11.2 Distribution Per Branch
**GET** `/api/reports/distribution`

**Query Parameters:**
- `start_date` (optional): Start date filter (ISO format)
- `end_date` (optional): End date filter (ISO format)

**Response (200 OK):**
```json
{
  "period": {
    "start": "2024-01-01",
    "end": "2024-01-31"
  },
  "distribution": [
    {
      "branch_name": "Main Branch",
      "sweets": [
        {
          "sweet_name": "Gulab Jamun",
          "quantity_sent": 100.0
        }
      ]
    }
  ]
}
```

### 11.3 Branch Sales Performance
**GET** `/api/reports/sales`

**Query Parameters:**
- `start_date` (optional): Start date filter (ISO format)
- `end_date` (optional): End date filter (ISO format)

**Response (200 OK):**
```json
{
  "period": {
    "start": "2024-01-01",
    "end": "2024-01-31"
  },
  "sales": [
    {
      "branch_name": "Main Branch",
      "total_orders": 50,
      "total_revenue": 50000.0,
      "average_order_value": 1000.0
    }
  ]
}
```

### 11.4 Raw Materials Usage
**GET** `/api/reports/raw-materials-usage`

**Query Parameters:**
- `start_date` (optional): Start date filter (ISO format)
- `end_date` (optional): End date filter (ISO format)

**Response (200 OK):**
```json
{
  "period": {
    "start": "2024-01-01",
    "end": "2024-01-31"
  },
  "usage": [
    {
      "material_name": "Sugar",
      "total_used": 500.0,
      "wastage": 25.0,
      "production_count": 100
    }
  ]
}
```

### 11.5 Low Stock Alerts
**GET** `/api/reports/alerts`

**Response (200 OK):**
```json
{
  "raw_materials": [
    {
      "material_id": 1,
      "name": "Sugar",
      "current_stock": 15.0,
      "reorder_level": 20.0
    }
  ],
  "finished_goods": [
    {
      "sweet_id": 1,
      "name": "Gulab Jamun",
      "current_stock": 18.0,
      "reorder_level": 20.0
    }
  ]
}
```

### 11.6 Export PDF Report
**GET** `/api/reports/export/pdf`

**Query Parameters:**
- `report_type`: One of `daily-production`, `distribution`, `sales`, `raw-materials-usage`, `alerts`
- `start_date` (optional): Start date filter
- `end_date` (optional): End date filter
- `date` (optional): Date for daily production report

**Response:** PDF file download

### 11.7 Export Excel Report
**GET** `/api/reports/export/excel`

**Query Parameters:** Same as PDF export

**Response:** Excel file (.xlsx) download

---

## Error Responses

All endpoints return consistent error responses:

**400 Bad Request:**
```json
{
  "error": "Error message describing what went wrong"
}
```

**401 Unauthorized:**
```json
{
  "error": "Invalid email or password"
}
```
or
```json
{
  "error": "Unauthorized"
}
```

**403 Forbidden:**
```json
{
  "error": "Access denied"
}
```

**404 Not Found:**
```json
{
  "error": "Resource not found"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Internal server error"
}
```

---

## User Roles

- **super_admin**: Full system access
- **kitchen_admin**: Production, recipes, raw materials, distribution management
- **branch_admin**: Branch-specific operations, orders, returns
- **user**: Basic order creation and viewing

---

## Notes

1. All dates should be in ISO 8601 format (e.g., `2024-01-01T00:00:00.000Z`)
2. All numeric values for stock, quantities, and prices are floats
3. JWT tokens should be included in the `Authorization` header for all authenticated requests
4. Some endpoints automatically update related entities (stock, etc.) in transactions
5. Branch-admin and user roles automatically filter data to their assigned branch

