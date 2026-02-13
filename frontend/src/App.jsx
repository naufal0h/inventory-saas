import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import ProductForm from './pages/ProductForm'
import Categories from './pages/Categories'
import Suppliers from './pages/Suppliers'
import Customers from './pages/Customers'
import Sales from './pages/Sales'
import Analytics from './pages/Analytics'
import Shops from './pages/Shops'
import Navbar from './components/Navbar'


function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }
  
  return user ? children : <Navigate to="/login" />
}

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Dashboard />
            </>
          </PrivateRoute>
        } />
        <Route path="/products" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Products />
            </>
          </PrivateRoute>
        } />
        <Route path="/products/new" element={
          <PrivateRoute>
            <>
              <Navbar />
              <ProductForm />
            </>
          </PrivateRoute>
        } />
        <Route path="/products/:id/edit" element={
          <PrivateRoute>
            <>
              <Navbar />
              <ProductForm />
            </>
          </PrivateRoute>
        } />
        <Route path="/categories" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Categories />
            </>
          </PrivateRoute>
        } />
        <Route path="/suppliers" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Suppliers />
            </>
          </PrivateRoute>
        } />
        <Route path="/customers" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Customers />
            </>
          </PrivateRoute>
        } />
        <Route path="/sales" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Sales />
            </>
          </PrivateRoute>
        } />
        <Route path="/analytics" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Analytics />
            </>
          </PrivateRoute>
        } />
        <Route path="/shops" element={
          <PrivateRoute>
            <>
              <Navbar />
              <Shops />
            </>
          </PrivateRoute>
        } />
      </Routes>

    </div>
  )
}

export default App
