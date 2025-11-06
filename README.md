# Sweets Management System - Backend API

A comprehensive backend API for managing sweets production, distribution, inventory, and sales operations.

## Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control (RBAC)
- **User Management**: Support for multiple user roles (super_admin, kitchen_admin, branch_admin, user)
- **Inventory Management**: Raw materials and finished goods tracking
- **Production Management**: Production logging with recipe tracking
- **Distribution System**: Track distribution of finished goods to branches
- **Order Management**: Order processing with stock validation
- **Returns Management**: Handle product returns from branches
- **Reports & Analytics**: 
  - Daily production summary
  - Distribution per branch
  - Branch sales performance
  - Raw material usage and wastage
- **Alerts**: Automatic alerts for low stock items
- **Export Functionality**: PDF and Excel export for reports

## Tech Stack

- **Node.js** + **Express.js**: Web framework
- **TypeScript**: Type-safe development
- **Prisma ORM**: Database ORM for PostgreSQL
- **JWT**: Authentication
- **bcrypt**: Password hashing
- **express-validator**: Request validation
- **cors** + **helmet**: Security middleware
- **jsPDF**: PDF generation
- **SheetJS (xlsx)**: Excel export

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd be1
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` file with your configuration:
```env
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://user:password@localhost:5432/sweets_db?schema=public"
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
BCRYPT_ROUNDS=10

# WhatsApp Configuration (Optional)
WHATSAPP_ENABLED=false
WHATSAPP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

4. Set up the database:
```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# (Optional) Seed the database
npm run prisma:seed
```

5. Start the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login user

### Users (super_admin only)
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Raw Materials (super_admin, kitchen_admin)
- `GET /api/raw-materials` - Get all raw materials
- `GET /api/raw-materials/:id` - Get raw material by ID
- `POST /api/raw-materials` - Create raw material
- `PUT /api/raw-materials/:id` - Update raw material
- `DELETE /api/raw-materials/:id` - Delete raw material

### Recipes (super_admin, kitchen_admin)
- `GET /api/recipes` - Get all recipes
- `GET /api/recipes/:id` - Get recipe by ID
- `POST /api/recipes` - Create recipe
- `PUT /api/recipes/:id` - Update recipe
- `DELETE /api/recipes/:id` - Delete recipe

### Production (super_admin, kitchen_admin)
- `GET /api/production` - Get production logs
- `POST /api/production` - Create production log

### Finished Goods (all authenticated users)
- `GET /api/finished-goods` - Get all finished goods
- `GET /api/finished-goods/:id` - Get finished good by ID
- `POST /api/finished-goods` - Create finished good (super_admin, kitchen_admin)
- `PUT /api/finished-goods/:id` - Update finished good (super_admin, kitchen_admin)
- `DELETE /api/finished-goods/:id` - Delete finished good (super_admin, kitchen_admin)

### Distribution (super_admin, kitchen_admin)
- `GET /api/distribution` - Get distribution logs
- `POST /api/distribution` - Create distribution log

### Branch Stock (all authenticated users)
- `GET /api/branch-stock` - Get branch stock

### Orders (branch_admin, user, super_admin, kitchen_admin)
- `GET /api/orders` - Get orders
- `GET /api/orders/:id` - Get order by ID
- `POST /api/orders` - Create order
- `PUT /api/orders/:id` - Update order
- `DELETE /api/orders/:id` - Delete order

### Returns (branch_admin, super_admin, kitchen_admin)
- `GET /api/returns` - Get returns
- `POST /api/returns` - Create return

### Reports (super_admin, kitchen_admin)
- `GET /api/reports/daily-production` - Daily production summary
- `GET /api/reports/distribution` - Distribution per branch
- `GET /api/reports/sales` - Branch sales performance
- `GET /api/reports/raw-materials-usage` - Raw material usage
- `GET /api/reports/alerts` - Get low stock alerts
- `GET /api/reports/export/pdf?report_type=...` - Export PDF report
- `GET /api/reports/export/excel?report_type=...` - Export Excel report

## User Roles

- **super_admin**: Full system access
- **kitchen_admin**: Production, recipes, raw materials, distribution management
- **branch_admin**: Branch-specific operations, orders, returns
- **user**: Basic order creation and viewing

## Authentication

All endpoints (except `/api/auth/login`) require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Database Schema

The system uses the following main entities:
- Users (with role-based access)
- Branches
- RawMaterials
- FinishedGoods
- Recipes (linking raw materials to finished goods)
- ProductionLog
- DistributionLog
- BranchSweetsStock
- Orders & OrderItems
- ReturnsLog

## Error Handling

The API uses consistent error responses:
```json
{
  "error": "Error message"
}
```

Status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `500`: Internal Server Error

## Development

```bash
# Development mode with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Prisma Studio (Database GUI)
npm run prisma:studio
```

## Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- Role-based access control (RBAC)
- Input validation with express-validator
- CORS and Helmet for security headers
- SQL injection protection via Prisma ORM

## License

ISC

