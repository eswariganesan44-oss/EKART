import { useNavigate } from "react-router-dom";

export default function OrderSuccess() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-12 max-w-md w-full text-center">
        <div className="text-6xl mb-5">🎉</div>
        <h1 className="text-3xl font-extrabold text-slate-800 mb-3">Order Placed!</h1>
        <p className="text-slate-500 mb-8 text-sm leading-relaxed">
          Thank you for your purchase. We've received your order and are processing it.
          You'll receive a confirmation shortly.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate("/orders")}
            className="px-6 py-2.5 border border-slate-200 rounded-md font-semibold text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            View My Orders
          </button>
          <button
            onClick={() => navigate("/products")}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-md font-semibold text-sm hover:bg-blue-700 transition-colors"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
