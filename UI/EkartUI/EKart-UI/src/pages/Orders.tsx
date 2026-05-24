import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getOrders } from "../services/orderService";
import type { OrderDto } from "../types/order";
import { ORDER_STATUS_COLORS } from "../types/order";

export default function Orders() {
  const [orders, setOrders]   = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const { user }              = useAuth();

  useEffect(() => {
    if (!user) return;
    const loadOrders = async () => {
      try {
        const data = await getOrders();
        setOrders(Array.isArray(data) ? data : []);
      } catch {
        setError("Failed to load your orders. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    loadOrders();
  }, [user]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">My Orders</h1>
        <div className="flex flex-col gap-4">
          {[1, 2].map(i => <div key={i} className="h-36 bg-slate-200 rounded-lg skeleton-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-800">My Orders</h1>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 border-l-4 border-l-red-500 rounded-lg text-red-700 text-sm font-medium">
          ⚠️ {error}
        </div>
      )}

      {!error && orders.length === 0 ? (
        <div className="text-center bg-white border border-slate-200 rounded-xl p-16 shadow-sm">
          <span className="text-5xl block mb-4">📦</span>
          <h3 className="font-bold text-slate-700 mb-1">No orders yet</h3>
          <p className="text-sm text-slate-500">You haven't placed any orders yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map(order => {
            const statusColor = ORDER_STATUS_COLORS[order.status] ?? "#64748b";
            return (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 mb-4">
                  <div className="flex flex-wrap gap-6">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Order</p>
                      <p className="font-semibold text-slate-800">#{order.id}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Date</p>
                      <p className="font-semibold text-slate-800">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric"
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Total</p>
                      <p className="font-semibold text-slate-800">₹{order.totalAmount.toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <span
                    className="text-xs font-bold uppercase tracking-wide text-white px-3 py-1 rounded-full"
                    style={{ backgroundColor: statusColor }}
                  >
                    {order.status}
                  </span>
                </div>

                {/* Details */}
                <div className="text-sm text-slate-600 flex flex-col gap-1 mb-3">
                  <p>
                    <strong className="text-slate-700">Shipping to: </strong>
                    {order.address || <em className="text-slate-400">No address</em>}
                  </p>
                  <p>
                    <strong className="text-slate-700">Payment: </strong>
                    {order.paymentMethod}
                  </p>
                </div>

                {/* Items */}
                {order.orderItems?.length > 0 && (
                  <div className="pt-3 border-t border-dashed border-slate-200">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Items</p>
                    <ul className="flex flex-col gap-1">
                      {order.orderItems.map((item, idx) => (
                        <li key={idx} className="flex justify-between text-sm">
                          <span className="font-medium text-slate-700">{item.productName}</span>
                          <span className="text-slate-500">
                            × {item.quantity} — ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
