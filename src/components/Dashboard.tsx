import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ProductsView } from "./ProductsView";
import { StockMovements } from "./StockMovements";
import { Reports } from "./Reports";
import { Settings } from "./Settings";
import { SignOutButton } from "../SignOutButton";

type View = "dashboard" | "products" | "stock" | "reports" | "settings";

export function Dashboard() {
  const [currentView, setCurrentView] = useState<View>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const currentUser = useQuery(api.users.getCurrentUser);
  const dashboardStats = useQuery(api.stock.getDashboardStats);
  const lowStockProducts = useQuery(api.products.getLowStockProducts);

  if (!currentUser?.profile) return null;

  const canAccessReports = currentUser.profile.role === "admin" || currentUser.profile.role === "manager";
  const canAccessSettings = currentUser.profile.role === "admin" || currentUser.profile.role === "manager";

  const navigation = [
    { id: "dashboard", name: "Dashboard", icon: "📊" },
    { id: "products", name: "Products", icon: "📦" },
    { id: "stock", name: "Stock Movements", icon: "📋" },
    ...(canAccessReports ? [{ id: "reports", name: "Reports", icon: "📈" }] : []),
    ...(canAccessSettings ? [{ id: "settings", name: "Settings", icon: "⚙️" }] : []),
  ];

  const handleNavClick = (viewId: View) => {
    setCurrentView(viewId);
    setSidebarOpen(false); // Close sidebar on mobile after selection
  };

  return (
    <div className="flex h-screen relative">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-gray-600 bg-opacity-75 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Fixed */}
      <div className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white border-r shadow-sm transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Sidebar header */}
        <div className="flex flex-col p-4 border-b">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900">Inventory Management</h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 lg:hidden"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-900">{currentUser.profile.name}</span>
              <span className="text-xs text-gray-500 capitalize">{currentUser.profile.role}</span>
            </div>
            <SignOutButton />
          </div>
        </div>

        <nav className="mt-4 lg:mt-8">
          <div className="px-4 space-y-2">
            {navigation.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id as View)}
                className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-md transition-colors ${
                  currentView === item.id
                    ? "bg-blue-100 text-blue-700"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                <span className="mr-3 text-lg">{item.icon}</span>
                <span className="truncate">{item.name}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-0">
        {/* Mobile navbar - Fixed at top */}
        <div className="lg:hidden fixed top-0 left-0 right-0 z-10 bg-white border-b shadow-sm px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-lg font-semibold text-gray-900">
            {navigation.find(nav => nav.id === currentView)?.name || "Dashboard"}
          </h1>
          <div className="w-10"></div> {/* Spacer for centering */}
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-auto pt-16 lg:pt-0">
          {currentView === "dashboard" && (
            <DashboardOverview stats={dashboardStats} lowStockProducts={lowStockProducts} />
          )}
          {currentView === "products" && <ProductsView />}
          {currentView === "stock" && <StockMovements />}
          {currentView === "reports" && canAccessReports && <Reports />}
          {currentView === "settings" && canAccessSettings && <Settings />}
        </div>
      </div>
    </div>
  );
}

function DashboardOverview({ stats, lowStockProducts }: { stats: any; lowStockProducts: any }) {
  if (stats === undefined || lowStockProducts === undefined) {
    return (
      <div className="p-3 sm:p-4 lg:p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 sm:h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-20 sm:h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6">
      <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Dashboard Overview</h2>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6 mb-4 sm:mb-6">
        <StatCard
          title="Total Products"
          value={stats.totalProducts}
          icon="📦"
          color="blue"
        />
        <StatCard
          title="Total Inventory Value"
          value={`KSH ${stats.totalValue.toLocaleString()}`}
          icon="💰"
          color="green"
        />
        <StatCard
          title="Low Stock Items"
          value={stats.lowStockCount}
          icon="⚠️"
          color="yellow"
        />
        <StatCard
          title="Out of Stock"
          value={stats.outOfStockCount}
          icon="🚫"
          color="red"
        />
        <StatCard
          title="Recent Inbound"
          value={stats.recentInbound}
          subtitle="Last 7 days"
          icon="📥"
          color="blue"
        />
        <StatCard
          title="Recent Outbound"
          value={stats.recentOutbound}
          subtitle="Last 7 days"
          icon="📤"
          color="purple"
        />
      </div>

      {/* Low Stock Alert */}
      {lowStockProducts && lowStockProducts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4 lg:p-6">
          <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-yellow-800 mb-2 sm:mb-3 lg:mb-4">
            ⚠️ Low Stock Alert ({lowStockProducts.length} items)
          </h3>
          <div className="space-y-2">
            {lowStockProducts.slice(0, 5).map((product: any) => (
              <div key={product._id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-xs sm:text-sm gap-1 sm:gap-0">
                <span className="font-medium">{product.name} ({product.sku})</span>
                <span className="text-yellow-700">
                  Stock: {product.totalStock} / Reorder: {product.reorderLevel}
                </span>
              </div>
            ))}
            {lowStockProducts.length > 5 && (
              <p className="text-xs sm:text-sm text-yellow-700 mt-2">
                And {lowStockProducts.length - 5} more items...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, color }: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: string;
  color: string;
}) {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    green: "bg-green-50 border-green-200 text-green-800",
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-800",
    red: "bg-red-50 border-red-200 text-red-800",
    purple: "bg-purple-50 border-purple-200 text-purple-800",
  };

  return (
    <div className={`p-3 sm:p-4 lg:p-6 rounded-lg border ${colorClasses[color as keyof typeof colorClasses]}`}>
      <div className="flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium opacity-75 truncate">{title}</p>
          <p className="text-base sm:text-lg lg:text-2xl font-bold truncate">{value}</p>
          {subtitle && <p className="text-xs opacity-60 mt-1">{subtitle}</p>}
        </div>
        <div className="text-lg sm:text-xl lg:text-2xl ml-2 flex-shrink-0">{icon}</div>
      </div>
    </div>
  );
}
