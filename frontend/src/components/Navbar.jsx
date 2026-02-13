import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { 
  LayoutDashboard, 
  Package, 
  Tags, 
  Truck, 
  Users, 
  ShoppingCart, 
  BarChart3, 
  Store,
  AlertTriangle,
  Building2,
  User,
  LogOut,
  ChevronDown,
  ArrowRightLeft,
  Menu
} from 'lucide-react'
import { useState, useEffect } from 'react'
import axios from 'axios'


export default function Navbar() {
  const { user, shops, currentShop, logout, switchShop } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [lowStockCount, setLowStockCount] = useState(0)
  const [showAccountMenu, setShowAccountMenu] = useState(false)
  const [showMainMenu, setShowMainMenu] = useState(false)


  useEffect(() => {
    if (currentShop) {
      fetchLowStockCount()
    }
  }, [currentShop])

  const fetchLowStockCount = async () => {
    try {
      const response = await axios.get('/api/products/low-stock/alerts', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setLowStockCount(response.data.length)
    } catch (error) {
      console.error('Failed to fetch low stock count')
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const handleSwitchShop = async (shopId) => {
    await switchShop(shopId)
    setShowAccountMenu(false)
    window.location.reload()
  }



  const mainNavItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' },
  ]

  const menuItems = [
    { path: '/products', icon: Package, label: 'Products', badge: lowStockCount > 0 ? lowStockCount : null },
    { path: '/categories', icon: Tags, label: 'Categories' },
    { path: '/suppliers', icon: Truck, label: 'Suppliers' },
    { path: '/customers', icon: Users, label: 'Customers' },
    { path: '/sales', icon: ShoppingCart, label: 'Sales' },
    { path: '/shops', icon: Building2, label: 'Shops' },
  ]


  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and Nav */}
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Store className="h-8 w-8 text-primary-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">Inventory SaaS</span>
            </div>
            
            <div className="hidden md:ml-6 md:flex md:items-center md:space-x-4">
              {/* Main Nav - Dashboard & Analytics */}
              {mainNavItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`inline-flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-100 text-primary-700'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {item.label}
                  </Link>
                )
              })}

              {/* Menu Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowMainMenu(!showMainMenu)}
                  className={`inline-flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    menuItems.some(item => location.pathname === item.path)
                      ? 'bg-primary-100 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Menu className="h-4 w-4 mr-2" />
                  Menu
                  <ChevronDown className="h-4 w-4 ml-1" />
                </button>

                {showMainMenu && (
                  <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    {menuItems.map((item) => {
                      const Icon = item.icon
                      const isActive = location.pathname === item.path
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => setShowMainMenu(false)}
                          className={`flex items-center px-4 py-2 text-sm hover:bg-gray-50 ${
                            isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                          }`}
                        >
                          <Icon className="h-4 w-4 mr-3" />
                          {item.label}
                          {item.badge && (
                            <span className="ml-auto bg-danger-500 text-white text-xs rounded-full px-2 py-0.5">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Right side - Low Stock Alert & Account Menu */}
          <div className="flex items-center gap-4">
            {lowStockCount > 0 && (
              <Link
                to="/products"
                className="flex items-center text-danger-600 hover:text-danger-700"
              >
                <AlertTriangle className="h-5 w-5 mr-1" />
                <span className="text-sm font-medium">{lowStockCount} Low Stock</span>
              </Link>
            )}

            {/* Account Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowAccountMenu(!showAccountMenu)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-blue-600" />
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500">{user?.role}</p>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>

              {showAccountMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  {/* User Info Header */}
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="font-medium text-gray-900">{user?.name}</p>
                    <p className="text-sm text-gray-500">{user?.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                      {user?.role}
                    </span>
                  </div>

                  {/* Current Shop */}
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs text-gray-500 uppercase font-medium mb-1">Current Shop</p>
                    <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                      <Store className="w-4 h-4" />
                      {currentShop?.shop_name || 'No Shop Selected'}
                    </p>
                  </div>

                  {/* Shop Switcher */}
                  {shops.length > 1 && (
                    <div className="py-2 border-b border-gray-100">
                      <p className="px-4 text-xs text-gray-500 uppercase font-medium mb-1">Switch Shop</p>
                      {shops.map((shop) => (
                        <button
                          key={shop.shop_id}
                          onClick={() => handleSwitchShop(shop.shop_id)}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 ${
                            shop.shop_id === currentShop?.shop_id
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-gray-700'
                          }`}
                        >
                          <ArrowRightLeft className="w-4 h-4" />
                          {shop.shop_name}
                          <span className="ml-auto text-xs text-gray-400">({shop.role})</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Logout */}
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>


      {/* Mobile Nav */}
      <div className="md:hidden border-t border-gray-200">
        <div className="flex overflow-x-auto py-2 px-4 space-x-4">
          {[...mainNavItems, ...menuItems].map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center min-w-[60px] p-2 rounded-md ${
                  isActive
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs mt-1">{item.label}</span>
                {item.badge && (
                  <span className="absolute -mt-1 ml-4 bg-danger-500 text-white text-xs rounded-full px-1.5 py-0.5">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      </div>

    </nav>
  )
}
