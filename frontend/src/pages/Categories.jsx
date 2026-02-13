import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { Plus, Edit2, Trash2, Tag, Loader2 } from 'lucide-react'
import axios from 'axios'

export default function Categories() {
  const { currentShop, isOwner } = useAuth()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [formData, setFormData] = useState({ name: '', description: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (currentShop) {
      fetchCategories()
    }
  }, [currentShop])

  const fetchCategories = async () => {
    try {
      const response = await axios.get('/api/categories', {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      setCategories(response.data)
    } catch (error) {
      console.error('Failed to fetch categories')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      if (editingCategory) {
        await axios.put(`/api/categories/${editingCategory.id}`, formData, {
          headers: { 'x-shop-id': currentShop.shop_id },
          withCredentials: true
        })
      } else {
        await axios.post('/api/categories', formData, {
          headers: { 'x-shop-id': currentShop.shop_id },
          withCredentials: true
        })
      }
      fetchCategories()
      closeModal()
    } catch (error) {
      alert('Failed to save category')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this category?')) return

    try {
      await axios.delete(`/api/categories/${id}`, {
        headers: { 'x-shop-id': currentShop.shop_id },
        withCredentials: true
      })
      fetchCategories()
    } catch (error) {
      alert('Failed to delete category. It may be in use by products.')
    }
  }

  const openModal = (category = null) => {
    setEditingCategory(category)
    setFormData(category ? { name: category.name, description: category.description || '' } : { name: '', description: '' })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingCategory(null)
    setFormData({ name: '', description: '' })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
          <p className="text-gray-600 mt-1">Organize your products</p>
        </div>
        {isOwner && (
          <button
            onClick={() => openModal()}
            className="btn-primary flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Category
          </button>
        )}
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.length === 0 ? (
          <div className="col-span-full card text-center py-12">
            <Tag className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500">No categories yet</p>
            <p className="text-sm text-gray-400 mt-1">Create categories to organize your products</p>
          </div>
        ) : (
          categories.map((category) => (
            <div key={category.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex items-center">
                  <div className="p-3 bg-primary-100 rounded-lg">
                    <Tag className="h-5 w-5 text-primary-600" />
                  </div>
                  <div className="ml-3">
                    <h3 className="font-semibold text-gray-900">{category.name}</h3>
                    <p className="text-sm text-gray-500">{category.product_count || 0} products</p>
                  </div>
                </div>
                {isOwner && (
                  <div className="flex space-x-1">
                    <button
                      onClick={() => openModal(category)}
                      className="p-2 text-gray-400 hover:text-primary-600"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(category.id)}
                      className="p-2 text-gray-400 hover:text-danger-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              {category.description && (
                <p className="mt-3 text-sm text-gray-600">{category.description}</p>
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
              {editingCategory ? 'Edit Category' : 'Add Category'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Name *</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Electronics"
                />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea
                  rows={3}
                  className="input"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Category description..."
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
