import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import axios from 'axios'
import { 
  Store, 
  Plus, 
  Users, 
  Settings, 
  ChevronRight, 
  Building2,
  Trash2,
  UserPlus,
  X,
  ArrowRightLeft,
  UserCog
} from 'lucide-react'

export default function Shops() {
  const { user, setShop } = useAuth()
  const navigate = useNavigate()
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showStaffModal, setShowStaffModal] = useState(false)
  const [selectedShop, setSelectedShop] = useState(null)
  const [staffList, setStaffList] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [selectedUserId, setSelectedUserId] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    email: ''
  })

  useEffect(() => {
    fetchShops()
    fetchAllUsers()
  }, [])

  const fetchShops = async () => {
    try {
      const response = await axios.get('/api/shops', { withCredentials: true })
      setShops(response.data)
    } catch (error) {
      console.error('Error fetching shops:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchAllUsers = async () => {
    try {
      const response = await axios.get('/api/users', { withCredentials: true })
      setAllUsers(response.data)
    } catch (error) {
      console.error('Error fetching users:', error)
    }
  }


  const handleCreateShop = async (e) => {
    e.preventDefault()
    try {
      await axios.post('/api/shops', formData, { withCredentials: true })
      setShowCreateModal(false)
      setFormData({ name: '', address: '', phone: '', email: '' })
      fetchShops()
    } catch (error) {
      console.error('Error creating shop:', error)
      alert('Failed to create shop')
    }
  }

  const handleSwitchShop = async (shopId) => {
    try {
      const response = await axios.post(`/api/shops/${shopId}/switch`, {}, { withCredentials: true })
      setShop(response.data.shop)
      navigate('/')
    } catch (error) {
      console.error('Error switching shop:', error)
      alert('Failed to switch shop')
    }
  }

  const fetchStaff = async (shop) => {
    try {
      const response = await axios.get(`/api/shops/${shop.id}/staff`, { withCredentials: true })
      setStaffList(response.data)
      setSelectedShop(shop)
      setShowStaffModal(true)
    } catch (error) {
      console.error('Error fetching staff:', error)
    }
  }

  const handleAddStaff = async (e) => {
    e.preventDefault()
    if (!selectedUserId) {
      alert('Please select a user')
      return
    }
    
    try {
      const selectedUser = allUsers.find(u => u.id === selectedUserId)
      await axios.post(`/api/shops/${selectedShop.id}/staff`, 
        { email: selectedUser.email, role: 'STAFF' }, 
        { withCredentials: true }
      )
      setSelectedUserId('')
      fetchStaff(selectedShop)
    } catch (error) {
      console.error('Error adding staff:', error)
      alert(error.response?.data?.error || 'Failed to add staff')
    }
  }


  const handleRemoveStaff = async (userId) => {
    if (!confirm('Remove this staff member?')) return
    try {
      await axios.delete(`/api/shops/${selectedShop.id}/staff/${userId}`, { withCredentials: true })
      fetchStaff(selectedShop)
    } catch (error) {
      console.error('Error removing staff:', error)
      alert('Failed to remove staff')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Shops</h1>
            <p className="text-gray-600 mt-1">Manage your stores and staff</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add New Shop
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shops.map((shop) => (
            <div key={shop.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <Store className="w-6 h-6 text-blue-600" />
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    shop.role === 'OWNER' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {shop.role}
                  </span>
                </div>
                
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{shop.name}</h3>
                <p className="text-gray-600 text-sm mb-4">{shop.address || 'No address set'}</p>
                
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-6">
                  {shop.phone && (
                    <span className="flex items-center gap-1">
                      <Building2 className="w-4 h-4" />
                      {shop.phone}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => handleSwitchShop(shop.id)}
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg transition-colors font-medium"
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                    Switch to This Shop
                  </button>
                  
                  {shop.role === 'OWNER' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => fetchStaff(shop)}
                        className="flex-1 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg transition-colors"
                      >
                        <UserCog className="w-4 h-4" />
                        Manage Staff
                      </button>
                      <button
                        className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-3 rounded-lg transition-colors"
                        title="Settings"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>


        {shops.length === 0 && (
          <div className="text-center py-12">
            <Store className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No shops yet</h3>
            <p className="text-gray-600 mb-4">Create your first shop to get started</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Create Shop
            </button>
          </div>
        )}
      </div>

      {/* Create Shop Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Create New Shop</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleCreateShop} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shop Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Main Street Store"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Full address"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Contact number"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="shop@example.com"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Shop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Management Modal */}
      {showStaffModal && selectedShop && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Manage Staff</h2>
                <p className="text-sm text-gray-600">{selectedShop.name}</p>
              </div>
              <button onClick={() => setShowStaffModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            {/* Add Staff Form */}
            <form onSubmit={handleAddStaff} className="mb-6 p-4 bg-gray-50 rounded-lg">
              <label className="block text-sm font-medium text-gray-700 mb-2">Add Staff Member</label>
              <div className="flex gap-2">
                <select
                  required
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  <option value="">Select a user...</option>
                  {allUsers
                    .filter(u => !staffList.some(s => s.user_id === u.id))
                    .map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                </select>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  Add
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {allUsers.filter(u => !staffList.some(s => s.user_id === u.id)).length === 0 
                  ? 'All registered users are already staff members' 
                  : 'Select from all registered users'}
              </p>
            </form>


            {/* Staff List */}
            <div className="space-y-3">
              <h3 className="font-medium text-gray-900">Current Staff</h3>
              {staffList.length === 0 ? (
                <p className="text-gray-500 text-sm">No staff members yet</p>
              ) : (
                staffList.map((staff) => (
                  <div key={staff.user_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-medium">
                          {staff.name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{staff.name}</p>
                        <p className="text-sm text-gray-600">{staff.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        staff.role === 'OWNER' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {staff.role}
                      </span>
                      {staff.role !== 'OWNER' && (
                        <button
                          onClick={() => handleRemoveStaff(staff.user_id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove staff"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
