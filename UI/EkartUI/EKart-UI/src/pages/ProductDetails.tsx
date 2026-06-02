import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchProductById } from "../services/productService";
import type { Product } from "../types/product";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { resolveImageUrl } from "../utils/imageUrl";

export default function ProductDetails() {
  const { id }       = useParams<{ id: string }>();
  const navigate     = useNavigate();
  const { addToCart, cartItems } = useCart();
  const { isAdmin }  = useAuth();

  const [product,  setProduct]  = useState<Product | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding,   setAdding]   = useState(false);
  const [added,    setAdded]    = useState(false);

  const inCart = cartItems.some(i => i.productId === product?.id);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        if (id) {
          const data = await fetchProductById(Number(id));
          setProduct(data);
        }
      } catch {
        setError("Product not found or failed to load.");
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [id]);

  // BUG-01 FIX: Replace alert() with inline state feedback
  const handleAddToCart = async () => {
    if (!product) return;
    setAdding(true);
    setError(null);
    try {
      await addToCart(product.id, quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 2500);
    } catch {
      setError("Failed to add to cart. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  // ── Loading / Error states ───────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="aspect-square bg-slate-200 rounded-xl skeleton-pulse" />
          <div className="flex flex-col gap-4">
            {[80, 40, 60, 100, 40].map((w, i) => (
              <div key={i} className={`h-6 bg-slate-200 rounded skeleton-pulse`} style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-12">
          <span className="text-5xl block mb-4">🔍</span>
          <h3 className="font-bold text-slate-700 mb-2">Product Not Found</h3>
          <p className="text-sm text-slate-500 mb-6">{error ?? "This product may have been removed."}</p>
          <button
            onClick={() => navigate("/products")}
            className="bg-blue-600 text-white px-6 py-2.5 rounded-md font-semibold hover:bg-blue-700 transition-colors"
          >
            Back to Products
          </button>
        </div>
      </div>
    );
  }

  // BUG-09 FIX: cap quantity at actual stock
  const maxQty    = product.stock ?? 99;
  const outOfStock = product.stock !== undefined && product.stock <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="text-sm text-slate-500 mb-6 flex items-center gap-2">
        <button onClick={() => navigate("/products")} className="hover:text-blue-600 transition-colors">
          ← Back to Products
        </button>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        {/* Image */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden aspect-square flex items-center justify-center">
          <img
            src={resolveImageUrl(product.imageUrl)}
            alt={product.name}
            className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.currentTarget.src = "/placeholder.png"; }}
          />
        </div>

        {/* Info */}
        <div className="flex flex-col gap-5">
          {product.categoryName && (
            <span className="text-xs font-bold uppercase tracking-widest text-blue-500">
              {product.categoryName}
            </span>
          )}

          <h1 className="text-3xl font-extrabold text-slate-800 leading-tight">
            {product.name}
          </h1>

          <p className="text-3xl font-bold text-blue-600">
            ₹{product.price.toLocaleString('en-IN')}
          </p>

          {/* Stock indicator */}
          {product.stock !== undefined && (
            <p className={`text-sm font-semibold ${outOfStock ? 'text-red-500' : product.stock <= 5 ? 'text-amber-600' : 'text-green-600'}`}>
              {outOfStock ? '✗ Out of Stock' : product.stock <= 5 ? `⚠ Only ${product.stock} left` : '✓ In Stock'}
            </p>
          )}

          <div className="border-t border-slate-200 pt-4">
            <p className="text-slate-600 text-sm leading-relaxed">{product.description}</p>
          </div>

          {/* Error banner */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Success banner */}
          {added && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border-l-4 border-green-500 rounded text-green-700 text-sm font-medium">
              ✅ Added to cart!
            </div>
          )}

          {/* Actions */}
          {!outOfStock && !isAdmin && (
            <div className="flex items-center gap-4">
              {/* Quantity — BUG-09 FIX: capped at maxQty */}
              <div className="flex items-center border border-slate-200 rounded-md overflow-hidden">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="px-3 py-2 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 transition-colors"
                  aria-label="Decrease quantity"
                >−</button>
                <span className="px-4 py-2 font-semibold text-sm border-x border-slate-200 min-w-[3rem] text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                  className="px-3 py-2 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 transition-colors"
                  aria-label="Increase quantity"
                >+</button>
              </div>

              <button
                onClick={inCart ? () => navigate("/cart") : handleAddToCart}
                disabled={adding}
                className={`flex-1 py-3 rounded-md font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed
                  ${inCart
                    ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
              >
                {adding ? 'Adding…' : inCart ? '✓ Go to Cart' : 'Add to Cart'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
