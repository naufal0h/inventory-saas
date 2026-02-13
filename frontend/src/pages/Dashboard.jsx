import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { 
  Package, 
  ShoppingCart, 
  Users, 
  TrendingUp, 
  AlertTriangle,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts'
import axios from 'axios'

export default function Dashboard() {
  const { currentShop, isOwner } = useAuth()
  const [stats, setStats] = useState(null)
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [recentSales, setRecentSales] = useState([])
  const [salesChartData, setSalesChartData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (currentShop) {
      fetchDashboardData()
    }
  }, [currentShop])

  const fetchDashboardData = async () => {
    try {
      const headers = { 'x-shop-id': currentShop.shop_id }
      
      // Fetch stats
      const statsRes = await axios.get('/api/analytics/dashboard', { 
        headers, 
        withCredentials: true 
      })
      setStats(statsRes.data)

      // Fetch low stock alerts
      const lowStockRes = await axios.get('/api/products/low-stock/alerts', {
        headers,
        withCredentials: true
      })
      setLowStockProducts(lowStockRes.data.slice(0, 5))

      // Fetch recent sales
      const salesRes = await axios.get('/api/sales/recent', {
        headers,
        withCredentials: true
      })
      setRecentSales(salesRes.data)

      // Fetch sales chart data
      const chartRes = await axios.get('/api/analytics/sales-trend', {
        headers,
        withCredentials: true
      })
      setSalesChartData(chartRes.data)
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const StatCard = ({ title, value, icon: Icon, trend, trendValue, color }) => (
    <div className="card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {trend && (
            <div className={`flex items-center mt-2 text-sm ${trend === 'up' ? 'text-success-600' : 'text-danger-600'}`}>
              {trend === 'up' ? <ArrowUpRight className="h-4 w-4 mr-1" /> : <ArrowDownRight className="h-4 w-4 mr-1" />}
              {trendValue}
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {currentShop?.shop_name} Dashboard
        </h1>
        <p className="text-gray-600 mt-1">
          Welcome back, {isOwner ? 'Owner' : 'Staff'} • {new Date().toLocaleDateString()}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Products"
          value={stats?.totalProducts || 0}
          icon={Package}
          color="bg-primary-500"
        />
        <StatCard
          title="Today's Sales"
          value={`$${stats?.todaySales?.toFixed(2) || '0.00'}`}
          icon={DollarSign}
          color="bg-success-500"
          trend="up"
          trendValue="+12% from yesterday"
        />
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers || 0}
          icon={Users}
          color="bg-blue-500"
        />
        <StatCard
          title="Low Stock Items"
          value={stats?.lowStockCount || 0}
          icon={AlertTriangle}
          color="bg-danger-500"
          trend={stats?.lowStockCount > 0 ? 'down' : 'up'}
          trendValue={stats?.lowStockCount > 0 ? 'Needs attention' : 'All good'}
        />
      </div>

      {/* Charts and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Sales Chart */}
        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Trend (Last 30 Days)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="sales" 
                  stroke="#0ea5e9" 
                  strokeWidth={2}
                  dot={{ fill: '#0ea5e9' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Low Stock Alerts</h3>
            <AlertTriangle className="h-5 w-5 text-danger-500" />
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No low stock items</p>
          ) : (
            <div className="space-y-3">
              {lowStockProducts.map((product) => (
                <div key={product.id} className="flex items-center justify-between p-3 bg-danger-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-sm text-gray-600">SKU: {product.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-danger-600">
                      {product.stock_quantity} left
                    </p>
                    <p className="text-xs text-gray-500">
                      Min: {product.low_stock_threshold}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Sales */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Recent Sales</h3>
          <ShoppingCart className="h-5 w-5 text-gray-400" />
        </div>
        {recentSales.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No recent sales</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="table-header">Product</th>
                  <th className="table-header">Customer</th>
                  <th className="table-header">Quantity</th>
                  <th className="table-header">Total</th>
                  <th className="table-header">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {recentSales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-gray-900">{sale.product_name}</p>
                        <p className="text-sm text-gray-500">{sale.sku}</p>
                      </div>
                    </td>
                    <td className="table-cell">{sale.customer_name || 'Walk-in'}</td>
                    <td className="table-cell">{sale.quantity}</td>
                    <td className="table-cell font-medium">${sale.total_price}</td>
                    <td className="table-cell text-gray-500">
                      {new Date(sale.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
