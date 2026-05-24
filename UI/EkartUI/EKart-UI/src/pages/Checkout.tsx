import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { placeOrder } from "../services/orderService";
import type { PlaceOrderDto } from "../types/order";

const PAYMENT_METHODS = ["Credit Card", "Debit Card", "UPI", "Cash on Delivery"] as const;

export default function Checkout() {
  const navigate = useNavigate();
  const { cartItems, cartTotal, refreshCart } = useCart();

  const [step, setStep]                       = useState<1 | 2>(1);
  const [address, setAddress]                 = useState("");
  const [paymentMethod, setPaymentMethod]     = useState("Credit Card");
  const [loading, setLoading]                 = useState(false);
  const [errorMsg, setErrorMsg]               = useState<string | null>(null);

  if (cartItems.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-12">
          <span className="text-5xl block mb-4">🛒</span>
          <p className="text-slate-600 mb-6">Your cart is empty.</p>
          <button
            className="bg-blue-600 text-white px-6 py-2.5 rounded-md font-semibold hover:bg-blue-700 transition-colors"
            onClick={() => navigate("/products")}
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) return;
    setStep(2);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const dto: PlaceOrderDto = { address, paymentMethod };
      await placeOrder(dto);
      await refreshCart();
      navigate("/order-success");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        {/* ── Left ──────────────────────────────────────────────────── */}
        <div>
          {/* Step Indicator */}
          <div className="flex items-center mb-6">
            {[{ n: 1, label: "Shipping" }, { n: 2, label: "Payment" }].map((s, i) => (
              <React.Fragment key={s.n}>
                <div className={`flex items-center gap-2 text-sm font-semibold pb-2 border-b-2 pr-6
                  ${step >= s.n ? 'text-blue-600 border-blue-600' : 'text-slate-400 border-slate-200'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                    ${step >= s.n ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                    {s.n}
                  </span>
                  {s.label}
                </div>
                {i === 0 && <div className="h-0.5 w-6 bg-slate-200 mb-2" />}
              </React.Fragment>
            ))}
          </div>

          {errorMsg && (
            <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 border-l-4 border-l-red-500 rounded-lg text-red-700 text-sm font-medium mb-4">
              ⚠️ {errorMsg}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
            {step === 1 ? (
              /* Step 1: Shipping */
              <form onSubmit={handleContinue}>
                <h3 className="text-base font-bold text-slate-800 mb-4">Shipping Address</h3>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="address">
                    Full Address
                  </label>
                  <textarea
                    id="address"
                    rows={4}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, City, State, ZIP Code"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-md text-sm outline-none
                               focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors resize-none"
                  />
                </div>
                <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-md font-semibold hover:bg-blue-700 transition-colors text-sm">
                  Continue to Payment →
                </button>
              </form>
            ) : (
              /* Step 2: Payment */
              <form onSubmit={handlePlaceOrder}>
                <h3 className="text-base font-bold text-slate-800 mb-4">Payment Method</h3>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {PAYMENT_METHODS.map(method => (
                    <label
                      key={method}
                      className={`flex items-center gap-2.5 p-3 border-2 rounded-lg cursor-pointer text-sm font-medium transition-all
                        ${paymentMethod === method
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 hover:border-blue-200 hover:bg-slate-50'
                        }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="accent-blue-600"
                      />
                      {method}
                    </label>
                  ))}
                </div>

                {(paymentMethod === "Credit Card" || paymentMethod === "Debit Card") && (
                  <div className="bg-slate-50 border border-dashed border-slate-300 rounded-lg p-4 mb-4 text-sm text-slate-500">
                    <p>Card ending in <strong className="text-slate-700">4242</strong></p>
                    <p>Demo mode — no real charge made.</p>
                  </div>
                )}

                <div className="bg-blue-50 border-l-4 border-blue-500 rounded-md px-4 py-2.5 mb-5 text-sm text-slate-600">
                  📦 Delivering to: <strong className="text-slate-800">{address}</strong>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-2.5 border border-slate-200 rounded-md text-sm font-semibold hover:bg-slate-50 transition-colors"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white py-2.5 rounded-md font-semibold hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors text-sm"
                  >
                    {loading ? "Processing…" : `Place Order · ₹${cartTotal.toLocaleString('en-IN')}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* ── Order Summary ─────────────────────────────────────────── */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sticky top-20">
          <h3 className="font-bold text-slate-800 mb-4 pb-3 border-b border-slate-200 text-sm">
            Order Summary
          </h3>
          <div className="flex flex-col gap-2.5 mb-4">
            {cartItems.map(item => (
              <div key={item.productId} className="flex justify-between items-start text-sm text-slate-600">
                <span className="flex-1 pr-2 truncate">
                  {item.productName}
                  <span className="text-slate-400 text-xs ml-1">× {item.quantity}</span>
                </span>
                <span className="font-medium text-slate-700 whitespace-nowrap">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-200 pt-3 flex justify-between font-bold text-slate-800">
            <span>Total</span>
            <span className="text-blue-600">₹{cartTotal.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
