import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar       from './components/Navbar';
import Home         from './pages/Home';
import Products     from './pages/Products';
import Login        from './pages/Login';
import Register     from './pages/Register';
import Cart         from './pages/Cart';
import Wishlist     from './pages/Wishlist';
import Checkout     from './pages/Checkout';
import Admin        from './pages/Admin';
import ProductDetails from './pages/ProductDetails';
import Orders       from './pages/Orders';
import OrderSuccess from './pages/OrderSuccess';

import { CartProvider }     from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import ProtectedRoute       from './components/ProtectedRoute';
import ErrorBoundary        from './components/ErrorBoundary';

function App() {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <CartProvider>
        <WishlistProvider>
          {!isAdminPath && <Navbar />}

          <main className="flex-1">
            <ErrorBoundary>
              <Routes>
                <Route path="/"             element={<Home />} />
                <Route path="/login"        element={<Login />} />
                <Route path="/register"     element={<Register />} />
                <Route path="/products"     element={<ProtectedRoute customerOnly={true} requireAuth={false}><Products /></ProtectedRoute>} />
                <Route path="/products/:id" element={<ProtectedRoute customerOnly={true} requireAuth={false}><ProductDetails /></ProtectedRoute>} />
                <Route path="/cart"         element={<ProtectedRoute customerOnly={true} requireAuth={false}><Cart /></ProtectedRoute>} />
                <Route path="/wishlist"     element={<ProtectedRoute customerOnly={true} requireAuth={false}><Wishlist /></ProtectedRoute>} />

                <Route path="/checkout"      element={<ProtectedRoute customerOnly={true}><Checkout /></ProtectedRoute>} />
                <Route path="/order-success" element={<ProtectedRoute customerOnly={true}><OrderSuccess /></ProtectedRoute>} />
                <Route path="/orders"        element={<ProtectedRoute customerOnly={true}><Orders /></ProtectedRoute>} />
                <Route path="/admin"         element={<ProtectedRoute adminOnly={true}><Admin /></ProtectedRoute>} />
              </Routes>
            </ErrorBoundary>
          </main>

          {!isAdminPath && (
            <footer className="bg-white border-t border-slate-200 py-6 text-center text-sm text-slate-500">
              © 2026 EKart. All rights reserved.
            </footer>
          )}
        </WishlistProvider>
      </CartProvider>
    </div>
  );
}

export default App;
