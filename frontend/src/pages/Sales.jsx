import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { 
  Plus, 
  Search, 
  ShoppingCart, 
  Minus, 
  Trash2, 
  Receipt,
  User,
  X
} from 'lucide-react'
import axios from 'axios'

export default function Sales() {
  const { currentShop, customers } = useAuth()
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [customersList, setCustomersList] = useState([])
  const [processing, setProcessing] = useState(false)
  const [showReceipt, setShowReceipt] = useState(null)

  useEffect(() => {
    if (currentShop) {
      fetchProducts()
      fetchCustomers()
    }
  }, [currentShop])

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/api/products', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setProducts(response.data.filter(p => p.stock_quantity > 0))
    } catch (error) {
      console.error('Failed to fetch products')
    }
  }

  const fetchCustomers = async () => {
    try {
      const response = await axios.get('/api/customers', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setCustomersList(response.data)
    } catch (error) {
      console.error('Failed to fetch customers')
    }
  }

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.product_id === product.id)
    if (existingItem) {
      if (existingItem.quantity < product.stock_quantity) {
        setCart(cart.map(item => 
          item.product_id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ))
      } else {
        alert('Not enough stock available')
      }
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        price: parseFloat(product.price),
        quantity: 1,
        max_stock: product.stock_quantity
      }])
    }
  }

  const updateQuantity = (productId, delta) => {
    setCart(cart.map(item => {
      if (item.product_id === productId) {
        const newQuantity = item.quantity + delta
        if (newQuantity > 0 && newQuantity <= item.max_stock) {
          return { ...item, quantity: newQuantity }
        }
      }
      return item
    }).filter(item => item.quantity > 0))
  }

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.product_id !== productId))
  }

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  }

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Cart is empty')
      return
    }

    setProcessing(true)
    try {
      const saleData = {
        customer_id: selectedCustomer?.id || null,
        items: cart.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.price
        }))
      }

      const response = await axios.post('/api/sales', saleData, {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })

      setShowReceipt(response.data)
      setCart([])
      setSelectedCustomer(null)
      fetchProducts() // Refresh stock
    } catch (error) {
      alert('Failed to process sale: ' + (error.response?.data?.error || 'Unknown error'))
    } finally {
      setProcessing(false)
    }
  }

  const filteredProducts = products.filter(product => 
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">New Sale</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Products List */}
        <div className="lg:col-span-2 space-y-6">
          {/* Search */}
          <div className="card">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search products by name or SKU..."
                className="input pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="card p-4 text-left hover:shadow-md transition-shadow"
              >
                <h3 className="font-medium text-gray-900 truncate">{product.name}</h3>
                <p className="text-sm text-gray-500">{product.sku}</p>
                <div className="flex justify-between items-center mt-2">
                  <span className="font-semibold text-primary-600">${product.price}</span>
                  <span className="text-sm text-gray-500">Stock: {product.stock_quantity}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Cart */}
        <div className="card h-fit">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center">
              <ShoppingCart className="h-5 w-5 mr-2" />
              Cart ({cart.length})
            </h2>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="text-sm text-danger-600 hover:text-danger-700"
              >
                Clear
              </button>
            )}
          </div>

          {/* Customer Selection */}
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <User className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-sm text-gray-600">
                  {selectedCustomer ? selectedCustomer.name : 'Walk-in Customer'}
                </span>
              </div>
              <button
                onClick={() => setShowCustomerModal(true)}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                {selectedCustomer ? 'Change' : 'Select'}
              </button>
            </div>
          </div>

          {/* Cart Items */}
          <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
            {cart.length === 0 ? (
              <p className="text-center text-gray-500 py-8">Cart is empty</p>
            ) : (
              cart.map((item) => (
                <div key={item.product_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium text-sm text-gray-900">{item.name}</h4>
                    <p className="text-xs text-gray-500">${item.price} each</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => updateQuantity(item.product_id, -1)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product_id, 1)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => removeFromCart(item.product_id)}
                      className="p-1 text-gray-400 hover:text-danger-600 ml-2"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Total */}
          <div className="border-t border-gray-200 pt-4">
            <div className="flex justify-between items-center mb-4">
              <span className="text-lg font-semibold">Total</span>
              <span className="text-2xl font-bold text-primary-600">
                ${calculateTotal().toFixed(2)}
              </span>
            </div>
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || processing}
              className="btn-primary w-full flex justify-center items-center"
            >
              {processing ? (
                <span>Processing...</span>
              ) : (
                <>
                  <Receipt className="h-4 w-4 mr-2" />
                  Complete Sale
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Customer Selection Modal */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Select Customer</h3>
              <button
                onClick={() => setShowCustomerModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => {
                  setSelectedCustomer(null)
                  setShowCustomerModal(false)
                }}
                className={`w-full p-3 text-left rounded-lg ${
                  !selectedCustomer ? 'bg-primary-50 border-primary-500' : 'bg-gray-50'
                } border`}
              >
                <span className="font-medium">Walk-in Customer</span>
              </button>
              {customersList.map((customer) => (
                <button
                  key={customer.id}
                  onClick={() => {
                    setSelectedCustomer(customer)
                    setShowCustomerModal(false)
                  }}
                  className={`w-full p-3 text-left rounded-lg ${
                    selectedCustomer?.id === customer.id ? 'bg-primary-50 border-primary-500' : 'bg-gray-50'
                  } border`}
                >
                  <span className="font-medium">{customer.name}</span>
                  {customer.phone && (
                    <span className="text-sm text-gray-500 ml-2">{customer.phone}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <div className="text-center mb-6">
              <h3 className="text-xl font-bold">{currentShop.shop_name}</h3>
              <p className="text-sm text-gray-500">Receipt #{showReceipt.sale_id.slice(0, 8)}</p>
              <p className="text-sm text-gray-500">
                {new Date().toLocaleString()}
              </p>
            </div>
            
            <div className="space-y-2 mb-4 text-sm">
              {showReceipt.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{item.name} x{item.quantity}</span>
                  <span>${item.total}</span>
                </div>
              ))}
            </div>
            
            <div className="border-t border-gray-200 pt-4 mb-6">
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>${showReceipt.total}</span>
              </div>
            </div>

            <button
              onClick={() => setShowReceipt(null)}
              className="btn-primary w-full"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
