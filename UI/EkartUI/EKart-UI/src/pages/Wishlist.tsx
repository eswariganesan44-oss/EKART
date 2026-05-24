import { useNavigate } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import ProductCard from "../components/ProductCard";

// BUG-02 FIX: Removed import "./Wishlist.css" — all old CSS class names replaced with Tailwind

export default function Wishlist() {
  const navigate = useNavigate();
  const { wishlistItems, loading } = useWishlist();

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">My Wishlist</h1>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-64 bg-slate-200 rounded-lg skeleton-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">My Wishlist</h1>
        {wishlistItems.length > 0 && (
          <p className="text-sm text-slate-500">{wishlistItems.length} item{wishlistItems.length !== 1 ? 's' : ''}</p>
        )}
      </div>

      {wishlistItems.length === 0 ? (
        <div className="text-center bg-white border border-slate-200 rounded-xl shadow-sm p-16">
          <span className="text-5xl block mb-4">🤍</span>
          <h3 className="font-bold text-slate-700 mb-2">Your wishlist is empty</h3>
          <p className="text-sm text-slate-500 mb-6">Save products you love to buy them later.</p>
          <button
            onClick={() => navigate("/products")}
            className="bg-blue-600 text-white px-6 py-2.5 rounded-md font-semibold hover:bg-blue-700 transition-colors"
          >
            Explore Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {wishlistItems.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
