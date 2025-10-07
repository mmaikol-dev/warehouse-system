# Inventory Management System

A comprehensive inventory management system built with React, Convex, and TailwindCSS. This system provides real-time inventory tracking, stock movements, user management, and detailed reporting capabilities.

## Features

- **Real-time Inventory Tracking**: Live updates of stock levels across multiple locations
- **Product Management**: Create, edit, and manage products with categories and suppliers
- **Stock Movements**: Track inbound, outbound, adjustments, and transfers
- **Multi-location Support**: Manage inventory across different warehouses or stores
- **User Roles & Permissions**: Admin, Manager, and Staff roles with appropriate access controls
- **Comprehensive Reports**: Stock levels, movement history, and low stock alerts
- **Mobile Responsive**: Works seamlessly on desktop, tablet, and mobile devices
- **Export Functionality**: Export reports to CSV format

## Tech Stack

- **Frontend**: React 18, TypeScript, TailwindCSS
- **Backend**: Convex (Real-time database and functions)
- **Authentication**: Convex Auth with username/password
- **Build Tool**: Vite
- **Styling**: TailwindCSS with responsive design

## Prerequisites

Before setting up the project locally, ensure you have:

- **Node.js** (version 18 or higher)
- **npm** or **yarn** package manager
- A **Convex account** (free at [convex.dev](https://convex.dev))

## Local Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd inventory-management-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Convex

#### Create a Convex Account
1. Go to [convex.dev](https://convex.dev) and sign up for a free account
2. Install the Convex CLI globally:
   ```bash
   npm install -g convex
   ```

#### Initialize Convex Project
1. Login to Convex:
   ```bash
   npx convex login
   ```

2. Create a new Convex project:
   ```bash
   npx convex init
   ```
   - Choose "Create a new project"
   - Give your project a name (e.g., "inventory-management")

### 4. Configure Environment Variables

Create a `.env.local` file in the root directory:

```bash
# Convex Configuration
VITE_CONVEX_URL=<your-convex-deployment-url>
```

The Convex URL will be provided after running `npx convex init`. It looks like:
`https://your-project-name-123.convex.cloud`

### 5. Deploy Convex Functions

Deploy the backend functions and schema to Convex:

```bash
npx convex deploy
```

This will:
- Deploy all functions in the `convex/` directory
- Set up the database schema
- Configure authentication

### 6. Start the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### 7. Initial Setup

#### Create Admin User
1. Open the application in your browser
2. Click "Sign Up" to create your first account
3. After signing up, you'll be prompted to set up your profile
4. Choose "Admin" as your role for full system access

#### Add Sample Data (Optional)
To get started quickly, you can add some sample data:

1. **Categories**: Electronics, Clothing, Books, etc.
2. **Suppliers**: Add supplier information
3. **Locations**: Main Warehouse, Store Front, etc.
4. **Products**: Add some test products with different categories

## Project Structure

```
├── convex/                 # Backend functions and schema
│   ├── auth.ts            # Authentication configuration
│   ├── schema.ts          # Database schema
│   ├── products.ts        # Product management functions
│   ├── stock.ts           # Stock movement functions
│   ├── users.ts           # User management functions
│   └── ...
├── src/
│   ├── components/        # React components
│   │   ├── Dashboard.tsx  # Main dashboard
│   │   ├── ProductsView.tsx
│   │   ├── StockMovements.tsx
│   │   └── ...
│   ├── App.tsx           # Main application component
│   └── main.tsx          # Application entry point
├── public/               # Static assets
└── package.json
```

## User Roles & Permissions

### Admin
- Full system access
- Manage users, products, categories, suppliers, locations
- View all reports
- Delete records

### Manager
- Manage products, categories, suppliers
- Record stock movements
- View reports
- Cannot delete critical records or manage users

### Staff
- View products and stock levels
- Record basic stock movements
- Limited reporting access

## Key Features Guide

### Product Management
1. Navigate to "Products" in the sidebar
2. Click "Add Product" to create new products
3. Fill in product details including SKU, category, supplier, and reorder levels
4. Products can be activated/deactivated as needed

### Stock Movements
1. Go to "Stock Movements" section
2. Use the action buttons to:
   - **Receive Goods**: Record incoming inventory
   - **Dispatch Goods**: Record outgoing inventory
   - **Adjust Stock**: Make corrections for damaged/lost items
   - **Transfer**: Move stock between locations

### Reports
1. Access "Reports" from the sidebar (Admin/Manager only)
2. Choose from:
   - **Current Stock Levels**: Real-time inventory status
   - **Stock Movements**: Historical movement data
   - **Low Stock Report**: Items below reorder level
3. Export reports to CSV for external analysis

## Development Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Deploy Convex functions
npx convex deploy

# View Convex dashboard
npx convex dashboard
```

## Troubleshooting

### Common Issues

1. **Convex Connection Error**
   - Ensure your `.env.local` file has the correct `VITE_CONVEX_URL`
   - Run `npx convex deploy` to ensure functions are deployed

2. **Authentication Issues**
   - Clear browser localStorage and try signing up again
   - Check Convex dashboard for authentication logs

3. **Permission Errors**
   - Ensure your user profile has the correct role assigned
   - Admin users have full access, others have limited permissions

### Getting Help

- Check the [Convex Documentation](https://docs.convex.dev)
- Review the browser console for error messages
- Ensure all dependencies are properly installed

## Production Deployment

### Deploy to Vercel/Netlify

1. Build the project:
   ```bash
   npm run build
   ```

2. Deploy the `dist` folder to your hosting platform

3. Set environment variables in your hosting platform:
   - `VITE_CONVEX_URL`: Your Convex deployment URL

### Convex Production Setup

1. In the Convex dashboard, create a production deployment
2. Update your environment variables to use the production Convex URL
3. Deploy functions to production:
   ```bash
   npx convex deploy --prod
   ```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and test thoroughly
4. Commit your changes: `git commit -m 'Add feature'`
5. Push to the branch: `git push origin feature-name`
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review existing issues for solutions

---

**Note**: This is a full-featured inventory management system suitable for small to medium businesses. The real-time capabilities provided by Convex make it ideal for multi-user environments where inventory data needs to be synchronized across different users and locations.
