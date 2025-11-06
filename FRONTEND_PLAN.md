# Frontend Development Plan - Sweets Management System

## 1. Technology Stack Recommendation

### Core Framework
- **React 18+** with TypeScript
- **Vite** (build tool) - Fast development and build times

### UI Library
- **Material-UI (MUI) v5** or **Ant Design** - Comprehensive component library
- **React Router v6** - Client-side routing
- **React Hook Form** - Form management
- **Zod** or **Yup** - Form validation

### State Management
- **React Query (TanStack Query)** - Server state management
- **Zustand** or **Context API** - Client state management (auth, UI state)

### HTTP Client
- **Axios** - API requests with interceptors for auth tokens

### Additional Libraries
- **date-fns** or **dayjs** - Date formatting
- **recharts** or **Chart.js** - Charts for reports
- **react-pdf** or **jsPDF** - PDF viewing/generation
- **xlsx** - Excel file handling
- **react-toastify** - Toast notifications

### Development Tools
- **ESLint** + **Prettier** - Code quality
- **TypeScript** - Type safety

---

## 2. Project Structure

```
frontend/
├── public/
├── src/
│   ├── api/
│   │   ├── client.ts          # Axios instance with interceptors
│   │   ├── auth.api.ts
│   │   ├── users.api.ts
│   │   ├── raw-materials.api.ts
│   │   ├── recipes.api.ts
│   │   ├── production.api.ts
│   │   ├── finished-goods.api.ts
│   │   ├── distribution.api.ts
│   │   ├── branch-stock.api.ts
│   │   ├── orders.api.ts
│   │   ├── returns.api.ts
│   │   └── reports.api.ts
│   ├── components/
│   │   ├── common/
│   │   │   ├── Layout/
│   │   │   │   ├── AppLayout.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── Header.tsx
│   │   │   │   └── Footer.tsx
│   │   │   ├── Loading.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── DataTable.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   ├── DatePicker.tsx
│   │   │   └── StatusBadge.tsx
│   │   ├── forms/
│   │   │   ├── UserForm.tsx
│   │   │   ├── RawMaterialForm.tsx
│   │   │   ├── RecipeForm.tsx
│   │   │   ├── ProductionForm.tsx
│   │   │   ├── DistributionForm.tsx
│   │   │   ├── OrderForm.tsx
│   │   │   └── ReturnForm.tsx
│   │   └── charts/
│   │       ├── ProductionChart.tsx
│   │       ├── SalesChart.tsx
│   │       └── StockChart.tsx
│   ├── pages/
│   │   ├── auth/
│   │   │   └── Login.tsx
│   │   ├── dashboard/
│   │   │   └── Dashboard.tsx
│   │   ├── users/
│   │   │   ├── UserList.tsx
│   │   │   ├── UserForm.tsx
│   │   │   └── UserDetail.tsx
│   │   ├── raw-materials/
│   │   │   ├── RawMaterialList.tsx
│   │   │   ├── RawMaterialForm.tsx
│   │   │   └── RawMaterialDetail.tsx
│   │   ├── recipes/
│   │   │   ├── RecipeList.tsx
│   │   │   ├── RecipeForm.tsx
│   │   │   └── RecipeDetail.tsx
│   │   ├── production/
│   │   │   ├── ProductionList.tsx
│   │   │   └── ProductionForm.tsx
│   │   ├── finished-goods/
│   │   │   ├── FinishedGoodsList.tsx
│   │   │   ├── FinishedGoodsForm.tsx
│   │   │   └── FinishedGoodsDetail.tsx
│   │   ├── distribution/
│   │   │   ├── DistributionList.tsx
│   │   │   └── DistributionForm.tsx
│   │   ├── branch-stock/
│   │   │   └── BranchStockList.tsx
│   │   ├── orders/
│   │   │   ├── OrderList.tsx
│   │   │   ├── OrderForm.tsx
│   │   │   └── OrderDetail.tsx
│   │   ├── returns/
│   │   │   ├── ReturnsList.tsx
│   │   │   └── ReturnForm.tsx
│   │   └── reports/
│   │       ├── ReportsDashboard.tsx
│   │       ├── DailyProductionReport.tsx
│   │       ├── DistributionReport.tsx
│   │       ├── SalesReport.tsx
│   │       ├── RawMaterialsUsageReport.tsx
│   │       └── AlertsReport.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── usePermissions.ts
│   │   └── useDebounce.ts
│   ├── store/
│   │   ├── authStore.ts        # Zustand store for auth
│   │   └── uiStore.ts           # UI state (sidebar, theme, etc.)
│   ├── utils/
│   │   ├── constants.ts
│   │   ├── permissions.ts
│   │   ├── formatters.ts
│   │   └── validators.ts
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── user.types.ts
│   │   ├── raw-material.types.ts
│   │   ├── recipe.types.ts
│   │   ├── production.types.ts
│   │   ├── finished-goods.types.ts
│   │   ├── distribution.types.ts
│   │   ├── order.types.ts
│   │   ├── return.types.ts
│   │   └── report.types.ts
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── routes/
│   │   ├── AppRoutes.tsx
│   │   └── ProtectedRoute.tsx
│   ├── App.tsx
│   └── main.tsx
├── .env
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 3. Core Features & Pages

### 3.1 Authentication Module
**Pages:**
- **Login Page** (`/login`)
  - Email/password form
  - Remember me option
  - Error handling
  - Redirect based on role after login

**Features:**
- JWT token storage (localStorage/sessionStorage)
- Auto-logout on token expiry
- Protected routes with role-based access

---

### 3.2 Dashboard (`/dashboard`)
**Features:**
- Role-based dashboard content
- Quick stats cards:
  - Total orders (today/week/month)
  - Low stock alerts
  - Pending distributions
  - Production summary
- Recent activities table
- Quick action buttons
- Charts for key metrics

**Role-specific views:**
- **Super Admin**: System-wide overview
- **Kitchen Admin**: Production & distribution focus
- **Branch Admin**: Branch-specific sales & stock
- **User**: Personal order history

---

### 3.3 User Management (`/users`)
**Access:** Super Admin only
**Pages:**
- User list with search/filter
- Create/Edit user form
- User detail view

**Features:**
- Filter by role, branch, status
- Bulk actions (activate/deactivate)
- Password reset functionality

---

### 3.4 Raw Materials Management (`/raw-materials`)
**Access:** Super Admin, Kitchen Admin
**Pages:**
- Raw materials list with stock levels
- Create/Edit form
- Detail view with usage history

**Features:**
- Low stock indicators (red badges)
- Stock level charts
- Reorder level alerts
- Price history tracking
- Filter by stock status

---

### 3.5 Recipes Management (`/recipes`)
**Access:** Super Admin, Kitchen Admin
**Pages:**
- Recipe list grouped by finished good
- Create/Edit recipe form (multi-step)
- Recipe detail with ingredients breakdown

**Features:**
- Visual recipe builder
- Cost calculation
- Recipe validation
- Duplicate recipe detection

---

### 3.6 Production Management (`/production`)
**Access:** Super Admin, Kitchen Admin
**Pages:**
- Production log list
- Production entry form

**Features:**
- Select finished good
- Enter quantity produced
- Track wastage
- Auto-update finished goods stock
- Filter by date range, product
- Production calendar view

---

### 3.7 Finished Goods Management (`/finished-goods`)
**Access:** All authenticated users (view), Super Admin/Kitchen Admin (manage)
**Pages:**
- Finished goods list
- Create/Edit form
- Detail view with production/distribution history

**Features:**
- Stock level indicators
- Price management
- Recipe association
- Stock history charts

---

### 3.8 Distribution Management (`/distribution`)
**Access:** Super Admin, Kitchen Admin
**Pages:**
- Distribution log list
- Distribution entry form

**Features:**
- Select finished good and branch
- Quantity validation against stock
- Auto-update branch stock
- Distribution timeline
- Filter by branch, date, product

---

### 3.9 Branch Stock Management (`/branch-stock`)
**Access:** All authenticated users
**Pages:**
- Branch stock overview (all branches for admins, own branch for branch users)
- Stock detail by branch/product

**Features:**
- Real-time stock levels
- Low stock alerts
- Stock history per branch
- Compare stock across branches

---

### 3.10 Orders Management (`/orders`)
**Access:** Branch Admin, User, Super Admin, Kitchen Admin
**Pages:**
- Order list with filters
- Create order form (with cart)
- Order detail/invoice view

**Features:**
- Shopping cart functionality
- Stock validation before order
- Order status tracking (pending, completed, cancelled)
- Invoice generation
- Filter by status, date, branch, customer
- Print order receipt

---

### 3.11 Returns Management (`/returns`)
**Access:** Branch Admin, Super Admin, Kitchen Admin
**Pages:**
- Returns list
- Create return form

**Features:**
- Select product and quantity
- Reason selection
- Auto-update branch stock
- Return history tracking
- Filter by branch, date, product

---

### 3.12 Reports & Analytics (`/reports`)
**Access:** Super Admin, Kitchen Admin
**Pages:**
- Reports dashboard
- Daily Production Report
- Distribution per Branch Report
- Branch Sales Performance Report
- Raw Materials Usage Report
- Low Stock Alerts Report

**Features:**
- Date range filters
- Export to PDF
- Export to Excel
- Interactive charts
- Data tables with sorting/filtering
- Print-friendly views

---

## 4. State Management Strategy

### Server State
- **React Query** for all API data
  - Automatic caching
  - Background refetching
  - Optimistic updates
  - Error handling

### Client State
- **Zustand** for:
  - Authentication state (user, token)
  - UI state (sidebar, theme, modals)
  - Selected filters/pagination

### Example Store Structure:
```typescript
// authStore.ts
interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => void;
}
```

---

## 5. Routing & Navigation

### Route Structure
```
/                    → Redirect to /dashboard or /login
/login               → Login page
/dashboard           → Dashboard (protected)
/users               → User management (protected, super_admin)
/raw-materials       → Raw materials (protected, admin/kitchen_admin)
/recipes             → Recipes (protected, admin/kitchen_admin)
/production          → Production logs (protected, admin/kitchen_admin)
/finished-goods      → Finished goods (protected)
/distribution        → Distribution logs (protected, admin/kitchen_admin)
/branch-stock        → Branch stock (protected)
/orders              → Orders (protected)
/returns             → Returns (protected, branch_admin+)
/reports             → Reports (protected, admin/kitchen_admin)
```

### Protected Route Component
- Check authentication
- Check role permissions
- Redirect to login if not authenticated
- Show 403 if insufficient permissions

---

## 6. UI/UX Design Guidelines

### Design System
- **Color Scheme:**
  - Primary: Sweet-themed colors (warm oranges, browns, or modern pastels)
  - Success: Green
  - Warning: Orange/Amber
  - Error: Red
  - Info: Blue

- **Typography:**
  - Clean, readable font (Inter, Roboto, or system fonts)
  - Clear hierarchy (H1-H6, body, caption)

- **Components:**
  - Consistent button styles
  - Loading states for all async operations
  - Error states with retry options
  - Empty states with helpful messages
  - Responsive design (mobile-first)

### Key UX Patterns
1. **Loading States:** Skeleton loaders or spinners
2. **Error Handling:** Toast notifications + inline errors
3. **Form Validation:** Real-time validation with clear messages
4. **Data Tables:** Pagination, sorting, filtering, search
5. **Modals:** Confirmation dialogs for destructive actions
6. **Breadcrumbs:** Navigation hierarchy
7. **Notifications:** Toast system for success/error messages

---

## 7. API Integration

### Axios Configuration
```typescript
// api/client.ts
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - Handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
    }
    return Promise.reject(error);
  }
);
```

### React Query Setup
```typescript
// Example hook
const useRawMaterials = () => {
  return useQuery({
    queryKey: ['raw-materials'],
    queryFn: () => rawMaterialsApi.getAll(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
```

---

## 8. Role-Based Access Control (RBAC)

### Permission Matrix

| Feature | Super Admin | Kitchen Admin | Branch Admin | User |
|---------|-------------|---------------|--------------|------|
| User Management | ✅ | ❌ | ❌ | ❌ |
| Raw Materials | ✅ | ✅ | ❌ | ❌ |
| Recipes | ✅ | ✅ | ❌ | ❌ |
| Production | ✅ | ✅ | ❌ | ❌ |
| Finished Goods | ✅ | ✅ | View | View |
| Distribution | ✅ | ✅ | ❌ | ❌ |
| Branch Stock | ✅ | ✅ | View (own) | View (own) |
| Orders | ✅ | ✅ | ✅ | ✅ |
| Returns | ✅ | ✅ | ✅ | ❌ |
| Reports | ✅ | ✅ | ❌ | ❌ |

### Permission Utilities
```typescript
// utils/permissions.ts
export const canManageUsers = (role: string) => role === 'super_admin';
export const canManageProduction = (role: string) => 
  ['super_admin', 'kitchen_admin'].includes(role);
// ... etc
```

---

## 9. Development Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Project setup (Vite + React + TypeScript)
- [ ] UI library integration
- [ ] Routing setup
- [ ] Authentication flow
- [ ] API client setup
- [ ] Basic layout (Header, Sidebar, Footer)

### Phase 2: Core Modules (Week 3-4)
- [ ] Dashboard
- [ ] User Management
- [ ] Raw Materials Management
- [ ] Finished Goods Management

### Phase 3: Production & Distribution (Week 5-6)
- [ ] Recipes Management
- [ ] Production Management
- [ ] Distribution Management
- [ ] Branch Stock Management

### Phase 4: Sales & Returns (Week 7-8)
- [ ] Orders Management
- [ ] Returns Management

### Phase 5: Reports & Polish (Week 9-10)
- [ ] Reports & Analytics
- [ ] Export functionality (PDF/Excel)
- [ ] Error handling & edge cases
- [ ] Performance optimization
- [ ] Testing
- [ ] Documentation

---

## 10. Environment Variables

```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=Sweets Management System
VITE_ENABLE_DEV_TOOLS=true
```

---

## 11. Testing Strategy

- **Unit Tests:** Jest + React Testing Library
- **Integration Tests:** Key user flows
- **E2E Tests:** Playwright or Cypress (optional)

---

## 12. Performance Optimization

- Code splitting (route-based)
- Lazy loading for heavy components
- Image optimization
- API response caching
- Virtual scrolling for large lists
- Debounced search inputs

---

## 13. Accessibility (a11y)

- Semantic HTML
- ARIA labels
- Keyboard navigation
- Screen reader support
- Color contrast compliance
- Focus management

---

## 14. Deployment Considerations

- Environment-specific builds
- API URL configuration
- Error tracking (Sentry)
- Analytics (optional)
- SEO considerations (meta tags)

---

This plan provides a comprehensive roadmap for building a modern, scalable frontend application that integrates seamlessly with your backend API.

