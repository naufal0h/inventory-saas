import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Plus, Edit2, Trash2, Users, Phone, Mail, ShoppingBag, Loader2 } from 'lucide-react'
import axios from 'axios'

export default function Customers() {
  const { currentShop, isOwner } = useAuth()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: ''
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (currentShop) {
      fetchCustomers()
    }
  }, [currentShop])

  const fetchCustomers = async () => {
    try {
      const response = await axios.get('/api/customers', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setCustomers(response.data)
    } catch (error) {
      console.error('Failed to fetch customers')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      if (editingCustomer) {
        await axios.put(`/api/customers/${editingCustomer.id}`, formData, {
          headers: { 'x-shop-id': currentShop.shop_id },
          withCredentials: true
        })
      } else {
        await axios.post('/api/customers', formData, {
          headers: { 'x-shop-id': currentShop.shop_id },
          withCredentials: true
        })
      }
      fetchCustomers()
      closeModal()
    } catch (error) {
      alert('Failed to save customer')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this customer?')) return

    try {
      await axios.delete(`/api/customers/${id}`, {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      fetchCustomers()
    } catch (error) {
      alert('Failed to delete customer')
    }
  }

  const openModal = (customer = null) => {
    setEditingCustomer(customer)
    setFormData(customer ? {
      name: customer.name,
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || ''
    } : {
      name: '',
      phone: '',
      email: '',
      address: ''
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingCustomer(null)
    setFormData({ name: '', phone: '', email: '', address: '' })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-600 mt-1">Manage your customer database</p>
        </div>
        <button
          onClick={() => openModal()}
          className="btn-primary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Customer
        </button>
      </div>

      {/* Customers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {customers.length === 0 ? (
          <div className="col-span-full card text-center py-12">
            <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500">No customers yet</p>
            <p className="text-sm text-gray-400 mt-1">Add customers to track their purchase history</p>
          </div>
        ) : (
          customers.map((customer) => (
            <div key={customer.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center">
                  <div className="p-3 bg-green-100 rounded-lg">
                    <Users className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="ml-3">
                    <h3 className="font-semibold text-gray-900">{customer.name}</h3>
                    <p className="text-sm text-gray-500">{customer.purchase_count || 0} purchases</p>
                  </div>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => openModal(customer)}
                    className="p-2 text-gray-400 hover:text-primary-600"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  {isOwner && (
                    <button
                      onClick={() => handleDelete(customer.id)}
                      className="p-2 text-gray-400 hover:text-danger-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-sm">
                {customer.phone && (
                  <div className="flex items-center text-gray-600">
                    <Phone className="h-4 w-4 mr-2 text-gray-400" />
                    {customer.phone}
                  </div>
                )}
                {customer.email && (
                  <div className="flex items-center text-gray-600">
                    <Mail className="h-4 w-4 mr-2 text-gray-400" />
                    {customer.email}
                  </div>
                )}
                {customer.address && (
                  <div className="flex items-start text-gray-600">
                    <ShoppingBag className="h-4 w-4 mr-2 text-gray-400 mt-0.5" />
                    <span>{customer.address}</span>
                  </div>
                )}
              </div>

              {customer.total_spent > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Spent</span>
                    <span className="font-semibold text-gray-900">${customer.total_spent}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-gray-500">Last Purchase</span>
                    <span className="text-gray-900">
                      {customer.last_purchase_date 
                        ? new Date(customer.last_purchase_date).toLocaleDateString()
                        : 'Never'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">
              {editingCustomer ? 'Edit Customer' : 'Add Customer'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Customer Name *</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Jane Doe"
                />
              </div>
              <div>
                <label className="label">Phone</label>
                <input
                  type="tel"
                  className="input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g., +1 234 567 890"
                />
              </div>
              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  className="input"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g., customer@email.com"
                />
              </div>
              <div>
                <label className="label">Address</label>
                <textarea
                  rows={2}
                  className="input"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Customer address..."
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary flex-1 flex justify-center"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
