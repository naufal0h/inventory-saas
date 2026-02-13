import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [shops, setShops] = useState([])
  const [currentShop, setCurrentShop] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await axios.get('/api/auth/me', { withCredentials: true })
      setUser(response.data.user)
      setShops(response.data.shops || [])
      setCurrentShop(response.data.currentShop)
    } catch (error) {
      setUser(null)
      setShops([])
      setCurrentShop(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    const response = await axios.post('/api/auth/login', 
      { email, password }, 
      { withCredentials: true }
    )
    setUser(response.data.user)
    setShops(response.data.shops || [])
    setCurrentShop(response.data.currentShop)
    return response.data
  }

  const register = async (email, password, name, shopName) => {
    const response = await axios.post('/api/auth/register', 
      { email, password, name, shopName }, 
      { withCredentials: true }
    )
    setUser(response.data.user)
    setShops(response.data.shop ? [response.data.shop] : [])
    setCurrentShop(response.data.shop)
    return response.data
  }

  const logout = async () => {
    await axios.post('/api/auth/logout', {}, { withCredentials: true })
    setUser(null)
    setShops([])
    setCurrentShop(null)
  }

  const switchShop = async (shopId) => {
    const response = await axios.post(`/api/shops/${shopId}/switch`, {}, { withCredentials: true })
    setCurrentShop(response.data.shop)
    // Refresh user data to get updated role
    await checkAuth()
    return response.data
  }

  const value = {
    user,
    shops,
    currentShop,
    loading,
    login,
    register,
    logout,
    switchShop,
    isAuthenticated: !!user,
    isOwner: user?.role === 'OWNER'
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
