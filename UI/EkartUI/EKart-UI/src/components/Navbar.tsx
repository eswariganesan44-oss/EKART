import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { cartCount } = useCart();
  const navigate  = useNavigate();

  // ── Search state ────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced navigation: wait 400ms after user stops typing, then navigate
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (value.trim()) {
        // Navigate to Products with search param — server-side search fires
        navigate(`/products?search=${encodeURIComponent(value.trim())}&page=1`);
      } else {
        // Cleared → go back to all products
        navigate('/products?page=1');
      }
    }, 400);
  };

  // Submit on Enter key
  const handleSearchSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}&page=1`);
    }
  };

  // Cleanup on unmount
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  // Listen for auth:logout event → navigate to /login
  useEffect(() => {
    const handleLogout = () => navigate('/login');
    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, [navigate]);

  return (
    <nav className="bg-white border-b border-slate-200 h-16 flex items-center sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between w-full gap-4">

        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-blue-600 tracking-tight shrink-0">
          EKart
        </Link>

        {/* ── Search — NOW CONNECTED ─────────────────────────────────── */}
        {!isAdmin && (
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={handleSearchChange}
                onKeyDown={handleSearchSubmit}
                placeholder="Search products…"
                className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-md text-sm
                           outline-none focus:border-blue-500 focus:bg-white transition-colors"
                aria-label="Search products"
              />
              {searchTerm && (
                <button
                  onClick={() => { setSearchTerm(''); navigate('/products?page=1'); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {/* Nav Links */}
        <div className="flex items-center gap-6 shrink-0">
          {!isAdmin && (
            <Link to="/products" className="text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors">
              Shop
            </Link>
          )}

          {user ? (
            <>
              {isAdmin && (
                <Link to="/admin" className="text-sm font-medium text-purple-600 hover:text-purple-700 transition-colors">
                  Admin
                </Link>
              )}
              {!isAdmin && (
                <>
                  <Link to="/orders" className="text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors">
                    Orders
                  </Link>
                  <Link to="/wishlist" className="text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors">
                    Wishlist
                  </Link>

                  {/* Cart with badge */}
                  <Link to="/cart" className="relative flex items-center gap-1 text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors">
                    Cart
                    {cartCount > 0 && (
                      <span className="absolute -top-2 -right-3 bg-blue-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full leading-none">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                </>
              )}

              {/* User profile */}
              <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                <span className="text-sm font-semibold text-slate-700">
                  Hi, {user.name.split(' ')[0]}
                </span>
                <button
                  onClick={logout}
                  className="text-xs font-semibold text-red-500 hover:text-red-700 hover:underline transition-colors"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors">
                Login
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}