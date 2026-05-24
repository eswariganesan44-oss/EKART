import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { resolveImageUrl } from "../utils/imageUrl";

export default function Cart() {
  const navigate = useNavigate();
  const { cartItems, cartTotal, isLoading, removeFromCart, updateQuantity } = useCart();

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">Shopping Cart</h1>
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-28 bg-slate-200 rounded-lg skeleton-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-800">Shopping Cart</h1>

      {cartItems.length === 0 ? (
        <div className="text-center bg-white border border-slate-200 rounded-lg shadow-sm p-16">
          <span className="text-5xl block mb-4">🛒</span>
          <h3 className="text-lg font-bold text-slate-700 mb-2">Your cart is empty</h3>
          <p className="text-sm text-slate-500 mb-6">Looks like you haven't added anything yet.</p>
          <button
            className="bg-blue-600 text-white px-6 py-2.5 rounded-md font-semibold hover:bg-blue-700 transition-colors"
            onClick={() => navigate("/products")}
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">

          {/* ── Cart Items ──────────────────────────────────────────── */}
          <div className="flex flex-col gap-3">
            {cartItems.map(item => (
              <div
                key={item.productId}
                className="bg-white border border-slate-200 rounded-lg shadow-sm p-4
                           grid grid-cols-[80px_1fr_auto] gap-4 items-center
                           hover:shadow-md transition-shadow"
              >
                <img
                  src={resolveImageUrl(item.imageUrl)}
                  alt={item.productName}
                  className="w-20 h-20 object-contain bg-slate-50 rounded-md border border-slate-100"
                  onError={(e) => { e.currentTarget.src = "/placeholder.png"; }}
                />
                <div>
                  <h3 className="font-semibold text-slate-800 text-sm mb-1">{item.productName}</h3>
                  <p className="text-slate-500 text-sm mb-3">₹{item.price.toLocaleString('en-IN')}</p>

                  <div className="flex items-center gap-4 flex-wrap">
                    {/* Quantity */}
                    <div className="flex items-center border border-slate-200 rounded-md overflow-hidden">
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 transition-colors"
                        aria-label="Decrease quantity"
                      >−</button>
                      <span className="px-4 py-1.5 font-semibold text-sm border-x border-slate-200">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 transition-colors"
                        aria-label="Increase quantity"
                      >+</button>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="text-sm font-semibold text-red-500 hover:text-red-700 hover:underline transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="text-right font-bold text-slate-800">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          {/* ── Order Summary ────────────────────────────────────────── */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-5 sticky top-20">
            <h3 className="font-bold text-slate-800 mb-4 pb-3 border-b border-slate-200">Order Summary</h3>

            <div className="flex justify-between text-sm text-slate-600 py-1.5">
              <span>Subtotal ({cartItems.reduce((a, i) => a + i.quantity, 0)} items)</span>
              <span>₹{cartTotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm py-1.5">
              <span className="text-slate-600">Shipping</span>
              <span className="text-green-600 font-semibold">Free</span>
            </div>

            <div className="border-t border-slate-200 mt-2 pt-3 flex justify-between font-bold text-slate-800 text-base">
              <span>Total</span>
              <span className="text-blue-600">₹{cartTotal.toLocaleString('en-IN')}</span>
            </div>

            <button
              onClick={() => navigate("/checkout")}
              className="mt-4 w-full bg-blue-600 text-white py-3 rounded-md font-semibold
                         hover:bg-blue-700 transition-colors text-sm"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
