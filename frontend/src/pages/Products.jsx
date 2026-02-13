import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Link } from 'react-router-dom'
import { 
  Plus, 
  Search, 
  AlertTriangle, 
  QrCode, 
  Download,
  Upload,
  Edit2,
  Trash2,
  Package
} from 'lucide-react'
import axios from 'axios'
import { QRCodeSVG } from 'qrcode.react'

export default function Products() {
  const { currentShop, isOwner } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [showQRModal, setShowQRModal] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(null)

  useEffect(() => {
    if (currentShop) {
      fetchProducts()
      fetchCategories()
    }
  }, [currentShop])

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/api/products', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setProducts(response.data)
    } catch (error) {
      console.error('Failed to fetch products:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await axios.get('/api/categories', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setCategories(response.data)
    } catch (error) {
      console.error('Failed to fetch categories:', error)
    }
  }

  const handleDelete = async (productId) => {
    try {
      await axios.delete(`/api/products/${productId}`, {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setProducts(products.filter(p => p.id !== productId))
      setShowDeleteModal(null)
    } catch (error) {
      alert('Failed to delete product')
    }
  }

  const handleExportCSV = async () => {
    try {
      const response = await axios.get('/api/products/export/csv', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true,
        responseType: 'blob'
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `products-${currentShop.shop_name}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      alert('Failed to export products')
    }
  }

  const handleImportCSV = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    try {
      await axios.post('/api/products/import/csv', formData, {
        headers: { 
          'x-shop-id': currentShop.shop_id,
          'Content-Type': 'multipart/form-data'
        },
        withCredentials: true
      })
      fetchProducts()
      alert('Products imported successfully')
    } catch (error) {
      alert('Failed to import products')
    }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = !selectedCategory || product.category_id === selectedCategory
    return matchesSearch && matchesCategory
  })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-600 mt-1">Manage your inventory</p>
        </div>
        <div className="mt-4 sm:mt-0 flex flex-wrap gap-3">
          {isOwner && (
            <>
              <button
                onClick={handleExportCSV}
                className="btn-secondary flex items-center"
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </button>
              <label className="btn-secondary flex items-center cursor-pointer">
                <Upload className="h-4 w-4 mr-2" />
                Import
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleImportCSV}
                  className="hidden"
                />
              </label>
            </>
          )}
          <Link
            to="/products/new"
            className="btn-primary flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search products by name or SKU..."
              className="input pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="input sm:w-48"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="table-header">Product</th>
                <th className="table-header">SKU</th>
                <th className="table-header">Category</th>
                <th className="table-header">Stock</th>
                <th className="table-header">Price</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                    <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No products found</p>
                    <p className="text-sm mt-1">Add your first product to get started</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0 bg-gray-100 rounded-lg flex items-center justify-center">
                          <Package className="h-5 w-5 text-gray-400" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {product.name}
                          </div>
                          {product.stock_quantity <= product.low_stock_threshold && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-danger-100 text-danger-800">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Low Stock
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell text-gray-500">{product.sku}</td>
                    <td className="table-cell text-gray-500">{product.category_name || '-'}</td>
                    <td className="table-cell">
                      <span className={`font-medium ${
                        product.stock_quantity <= product.low_stock_threshold
                          ? 'text-danger-600'
                          : 'text-gray-900'
                      }`}>
                        {product.stock_quantity}
                      </span>
                      <span className="text-gray-500 text-xs ml-1">
                        / {product.low_stock_threshold} min
                      </span>
                    </td>
                    <td className="table-cell font-medium">${product.price}</td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setShowQRModal(product)}
                          className="p-2 text-gray-400 hover:text-primary-600"
                          title="View QR Code"
                        >
                          <QrCode className="h-4 w-4" />
                        </button>
                        <Link
                          to={`/products/${product.id}/edit`}
                          className="p-2 text-gray-400 hover:text-primary-600"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Link>
                        {isOwner && (
                          <button
                            onClick={() => setShowDeleteModal(product)}
                            className="p-2 text-gray-400 hover:text-danger-600"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Product QR Code</h3>
            <div className="flex justify-center mb-4">
              <QRCodeSVG 
                value={JSON.stringify({
                  id: showQRModal.id,
                  sku: showQRModal.sku,
                  name: showQRModal.name
                })}
                size={200}
              />
            </div>
            <p className="text-center text-sm text-gray-600 mb-4">
              {showQRModal.name} ({showQRModal.sku})
            </p>
            <button
              onClick={() => setShowQRModal(null)}
              className="btn-secondary w-full"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Product?</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete "{showDeleteModal.name}"? This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteModal(null)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteModal.id)}
                className="btn-danger flex-1"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
