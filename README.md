# Inventory SaaS for Small Shops

A comprehensive inventory management system designed for small retail businesses with multi-store support, product tracking, low stock alerts, sales analytics, and role-based access control.

## Features

### Core Features
- **Multi-Store Support** - Manage multiple shop locations from a single dashboard
- **Product Tracking** - Track stock levels, SKUs, barcodes, and product details
- **Low Stock Alerts** - Automatic alerts when inventory falls below threshold
- **Sales Analytics** - Real-time sales data with charts and reports
- **Role-Based Access** - Owner and Staff roles with different permissions

### Enhanced Features
- **Product Categories** - Organize products into categories
- **Supplier Management** - Track vendors and supplier information
- **Customer Database** - Store customer information and purchase history
- **Purchase Orders** - Create and manage restocking orders
- **Inventory Adjustments** - Manual stock adjustments with audit trail
- **Barcode/QR Code Support** - Generate and scan product barcodes
- **CSV Import/Export** - Bulk import products and export reports
- **Receipt Generation** - Print or email sales receipts
- **Audit Logs** - Track all changes made by users

## Tech Stack

### Backend
- **Node.js** + **Express.js** - REST API server
- **PostgreSQL** - Relational database
- **JWT** - Authentication with httpOnly cookies
- **bcryptjs** - Password hashing
- **QRCode** - Barcode generation
- **json2csv** - CSV export functionality

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Recharts** - Data visualization
- **Axios** - HTTP client
- **Lucide React** - Icons
- **QRCode.react** - QR code display
- **PapaParse** - CSV parsing

## Project Structure

```
inventory-saas/
├── backend/
│   ├── server.js          # Main Express server with all API routes
│   ├── db.js              # PostgreSQL connection pool
│   ├── init-db.js         # Database initialization script
│   ├── package.json       # Backend dependencies
│   └── .env               # Environment variables
└── frontend/
    ├── src/
    │   ├── App.jsx        # Main app component with routes
    │   ├── main.jsx       # React entry point
    │   ├── index.css      # Global styles
    │   ├── context/
    │   │   └── AuthContext.jsx    # Authentication context
    │   ├── components/
    │   │   └── Navbar.jsx         # Navigation component
    │   └── pages/
    │       ├── Login.jsx          # Login page
    │       ├── Register.jsx       # Registration page
    │       ├── Dashboard.jsx      # Analytics dashboard
    │       ├── Products.jsx       # Product list
    │       ├── ProductForm.jsx    # Add/Edit product
    │       ├── Categories.jsx     # Category management
    │       ├── Suppliers.jsx      # Supplier management
    │       ├── Customers.jsx      # Customer management
    │       ├── Sales.jsx          # Sales recording
    │       └── Analytics.jsx      # Detailed analytics
    ├── package.json       # Frontend dependencies
    ├── vite.config.js     # Vite configuration
    ├── tailwind.config.js # Tailwind CSS configuration
    └── index.html         # HTML entry point
```

## Database Schema

### Tables
1. **users** - User accounts (id, email, password, name, role, avatar_url)
2. **shops** - Store locations (id, name, address, phone, email, owner_id)
3. **shop_members** - User-shop relationships (shop_id, user_id, role)
4. **categories** - Product categories (id, shop_id, name, description)
5. **suppliers** - Vendor information (id, shop_id, name, contact, email, phone, address)
6. **products** - Product catalog (id, shop_id, name, sku, barcode, description, category_id, supplier_id, cost_price, selling_price, stock_quantity, low_stock_threshold, is_active)
7. **sales** - Sales transactions (id, shop_id, customer_id, total_amount, payment_method, receipt_number, notes, created_by)
8. **sale_items** - Individual sale line items (sale_id, product_id, quantity, unit_price, total_price)
9. **customers** - Customer database (id, shop_id, name, email, phone, address)
10. **purchase_orders** - Restocking orders (id, shop_id, supplier_id, status, total_amount)
11. **purchase_order_items** - PO line items (po_id, product_id, quantity, unit_price)
12. **inventory_adjustments** - Stock change log (shop_id, product_id, adjustment_type, quantity_change, previous_quantity, new_quantity, reason, adjusted_by)
13. **audit_logs** - Activity tracking (shop_id, user_id, action, entity_type, entity_id, details)

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd inventory-saas
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Set up PostgreSQL database**
   - Create a database named `inventory_saas`
   - Update `backend/.env` with your database credentials

5. **Initialize database tables**
   ```bash
   cd backend
   npm run init-db
   ```

6. **Start the backend server**
   ```bash
   npm run dev
   ```

7. **Start the frontend development server**
   ```bash
   cd ../frontend
   npm run dev
   ```

8. **Open the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000

### Default Login
After registration, you can log in with the credentials you created during registration.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user with shop
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Shops
- `GET /api/shops` - List user's shops
- `POST /api/shops` - Create new shop
- `POST /api/shops/:id/switch` - Switch current shop

### Products
- `GET /api/products` - List products (with search, filter, low stock)
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product
- `GET /api/products/low-stock/alerts` - Get low stock alerts
- `GET /api/products/:id/barcode` - Generate QR code
- `GET /api/products/export` - Export to CSV

### Categories
- `GET /api/categories` - List categories
- `POST /api/categories` - Create category

### Suppliers
- `GET /api/suppliers` - List suppliers
- `POST /api/suppliers` - Create supplier

### Customers
- `GET /api/customers` - List customers
- `POST /api/customers` - Create customer

### Sales
- `GET /api/sales` - List sales
- `GET /api/sales/:id` - Get sale details
- `POST /api/sales` - Create sale
- `GET /api/sales/stats` - Get sales statistics

### Analytics
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/inventory` - Inventory analytics

## Environment Variables

Create a `.env` file in the `backend` directory:

```env
PORT=5000
JWT_SECRET=your-secret-key
FRONTEND_URL=http://localhost:5173

# PostgreSQL
PGHOST=localhost
PGUSER=postgres
PGPASSWORD=your-password
PGDATABASE=inventory_saas
PGPORT=5432

# For cloud deployment
# DATABASE_URL=postgresql://user:password@host/database?sslmode=require
```

## User Roles

### Owner
- Full access to all features
- Can create/manage shops
- Can add/remove staff members
- Can view audit logs
- Can export data

### Staff
- Can view products and inventory
- Can create sales
- Can view customers
- Cannot delete products or shops
- Cannot view audit logs

## Mobile Responsiveness

The application is optimized for:
- Desktop browsers
- Tablets (common in retail environments)
- Mobile phones

Touch-friendly interface with quick actions for fast checkout.

## Security Features

- JWT-based authentication with httpOnly cookies
- Password hashing with bcryptjs
- Role-based access control
- SQL injection prevention via parameterized queries
- CORS configuration
- Audit logging for all changes

## License

MIT License

## Support

For support, email support@inventory-saas.com or create an issue in the repository.
