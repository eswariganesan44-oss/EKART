import React, { useEffect, useState, useCallback } from "react";
import { getProducts, createProduct, updateProduct, deleteProduct } from "../services/productService";
import { fetchCategories, createCategory, deleteCategory, updateCategory } from "../services/categoryService";
import { getAllOrders, updateOrderStatus } from "../services/orderService";
import type { Category } from "../services/categoryService";
import type { Product } from "../types/product";
import type { OrderDto } from "../types/order";
import { ORDER_STATUS_COLORS } from "../types/order";
import { resolveImageUrl } from "../utils/imageUrl";

// ── Valid order statuses ────────────────────────────────────────────────────
const ORDER_STATUSES = ["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"] as const;
//type OrderStatus = typeof ORDER_STATUSES[number];

type AdminTab = "products" | "categories" | "orders";

// Shared input class
const input = "w-full px-3 py-2 border border-slate-200 rounded-md text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors";

export default function Admin() {
  const [activeTab, setActiveTab] = useState<AdminTab>("products");

  // ── Product state ──────────────────────────────────────────────────────────
  const [products,         setProducts]         = useState<Product[]>([]);
  const [categories,       setCategories]       = useState<Category[]>([]);
  const [productForm,      setProductForm]      = useState({ name: "", description: "", price: 0, imageUrl: "", categoryId: 0 });
  const [editingProduct,   setEditingProduct]   = useState<number | null>(null);
  const [confirmDeleteId,  setConfirmDeleteId]  = useState<number | null>(null);
  const [productError,     setProductError]     = useState<string | null>(null);

  // ── Category state ─────────────────────────────────────────────────────────
  const [categoryName,            setCategoryName]            = useState("");
  const [editingCategory,         setEditingCategory]         = useState<number | null>(null);
  const [confirmCategoryDeleteId, setConfirmCategoryDeleteId] = useState<number | null>(null);

  // ── Order state ────────────────────────────────────────────────────────────
  const [orders,       setOrders]       = useState<OrderDto[]>([]);
  const [ordersLoading,setOrdersLoading]= useState(false);
  const [ordersError,  setOrdersError]  = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<number | null>(null); // orderId being updated

  // ── Load products + categories ────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const [prodData, catData] = await Promise.all([getProducts(), fetchCategories()]);
      setProducts(prodData.items);
      setCategories(catData);
    } catch {
      /* non-fatal — silently logged by browser */
    }
  }, []);

  // ── Load all orders (admin) ───────────────────────────────────────────────
  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const data = await getAllOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      setOrdersError("Failed to load orders. Please try again.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Load orders only when that tab is opened
  useEffect(() => {
    if (activeTab === "orders") loadOrders();
  }, [activeTab, loadOrders]);

  // ── Product handlers ───────────────────────────────────────────────────────
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductError(null);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct, productForm);
      } else {
        await createProduct(productForm);
      }
      setProductForm({ name: "", description: "", price: 0, imageUrl: "", categoryId: 0 });
      setEditingProduct(null);
      loadData();
    } catch {
      setProductError("Failed to save product. Check all required fields.");
    }
  };

  // ── Category handlers ──────────────────────────────────────────────────────
  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await updateCategory(editingCategory, { id: editingCategory, name: categoryName });
      } else {
        await createCategory({ name: categoryName });
      }
      setCategoryName("");
      setEditingCategory(null);
      loadData();
    } catch { /* handled by UI */ }
  };

  const handleDeleteProduct  = async (id: number) => { await deleteProduct(id);  setConfirmDeleteId(null);         loadData(); };
  const handleDeleteCategory = async (id: number) => { await deleteCategory(id); setConfirmCategoryDeleteId(null); loadData(); };

  // ── Order status update ────────────────────────────────────────────────────
  const handleStatusChange = async (orderId: number, status: string) => {
    setStatusUpdating(orderId);
    try {
      await updateOrderStatus(orderId, status);
      setOrders(prev =>
        prev.map(o => o.id === orderId ? { ...o, status } : o)
      );
    } catch {
      setOrdersError(`Failed to update order #${orderId}.`);
    } finally {
      setStatusUpdating(null);
    }
  };

  // ── Shared styles ──────────────────────────────────────────────────────────
  const thClass  = "text-left text-xs font-bold text-slate-500 uppercase tracking-wider px-4 py-3";
  const tdClass  = "px-4 py-3 text-sm text-slate-700";
  const tabClass = (t: AdminTab) =>
    `px-5 py-2.5 text-sm font-semibold rounded-md transition-colors ${
      activeTab === t
        ? "bg-blue-600 text-white"
        : "text-slate-600 hover:bg-slate-100"
    }`;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Admin Dashboard</h1>

      {/* ── Tabs ──────────────────────────────────────────────────────── */}
      <div className="flex gap-2 mb-6">
        <button className={tabClass("products")}   onClick={() => setActiveTab("products")}>  📦 Products   </button>
        <button className={tabClass("categories")} onClick={() => setActiveTab("categories")}>🏷️ Categories </button>
        <button className={tabClass("orders")}     onClick={() => setActiveTab("orders")}>    🛒 Orders     </button>
      </div>

      {/* ══ PRODUCTS TAB ══════════════════════════════════════════════════ */}
      {activeTab === "products" && (
        <div className="flex flex-col gap-6">
          {/* Form */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-4 text-base">
              {editingProduct ? "✏️ Edit Product" : "➕ Add New Product"}
            </h3>
            {productError && (
              <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded">
                ⚠️ {productError}
              </div>
            )}
            <form onSubmit={handleProductSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input className={input} type="text"   placeholder="Product Name *" required value={productForm.name}
                onChange={e => setProductForm({...productForm, name: e.target.value})} />
              <input className={input} type="number" placeholder="Price *"         required value={productForm.price || ""}
                onChange={e => setProductForm({...productForm, price: Number(e.target.value)})} />
              <div className="md:col-span-1">
                <input className={input} type="text"   placeholder="Image URL"               value={productForm.imageUrl}
                  onChange={e => setProductForm({...productForm, imageUrl: e.target.value})} />
                <p className="text-[10px] text-slate-500 mt-1">Supports Google Drive links & direct image URLs</p>
              </div>
              <div className="md:col-span-2 border border-dashed border-slate-200 rounded-lg p-2 bg-slate-50 flex items-center gap-4">
                <div className="w-20 h-20 bg-white rounded border border-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                  <img 
                    src={resolveImageUrl(productForm.imageUrl)} 
                    alt="Preview" 
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => { e.currentTarget.src = "/placeholder.png"; }}
                  />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700">Image Preview</p>
                  <p className="text-[10px] text-slate-500 line-clamp-1">{productForm.imageUrl || 'No URL provided'}</p>
                  {!productForm.imageUrl && <p className="text-[10px] text-amber-600 font-medium">⚠️ Please enter a valid image URL</p>}
                  {productForm.imageUrl && productForm.imageUrl.includes('drive.google.com') && (
                    <p className="text-[10px] text-green-600 font-medium">✨ Google Drive link detected & optimized</p>
                  )}
                </div>
              </div>
              <select className={input} value={productForm.categoryId}
                onChange={e => setProductForm({...productForm, categoryId: Number(e.target.value)})}>
                <option value={0}>Select Category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <textarea className={`${input} md:col-span-2 resize-none`} rows={3}
                placeholder="Description"
                value={productForm.description}
                onChange={e => setProductForm({...productForm, description: e.target.value})} />
              <div className="md:col-span-2 flex gap-3">
                <button type="submit" className="bg-blue-600 text-white px-5 py-2 rounded-md text-sm font-semibold hover:bg-blue-700 transition-colors">
                  {editingProduct ? "Update Product" : "Add Product"}
                </button>
                {editingProduct && (
                  <button type="button" onClick={() => { setEditingProduct(null); setProductForm({ name: "", description: "", price: 0, imageUrl: "", categoryId: 0 }); }}
                    className="px-5 py-2 border border-slate-200 rounded-md text-sm font-semibold hover:bg-slate-50 transition-colors">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="font-bold text-slate-800">All Products ({products.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thClass}>Image</th>
                    <th className={thClass}>Name</th>
                    <th className={thClass}>Price</th>
                    <th className={thClass}>Category</th>
                    <th className={thClass}>Stock</th>
                    <th className={thClass}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className={tdClass}>
                        <img src={resolveImageUrl(p.imageUrl)} alt={p.name}
                          className="w-12 h-12 object-contain rounded bg-slate-100"
                          onError={e => { e.currentTarget.src = "/placeholder.png"; }} />
                      </td>
                      <td className={`${tdClass} font-medium max-w-[200px] truncate`} title={p.name}>{p.name}</td>
                      <td className={tdClass}>₹{p.price.toLocaleString('en-IN')}</td>
                      <td className={tdClass}>{p.categoryName ?? "—"}</td>
                      <td className={tdClass}>
                        <span className={`font-semibold ${p.stock === 0 ? 'text-red-500' : 'text-slate-700'}`}>
                          {p.stock ?? "—"}
                        </span>
                      </td>
                      <td className={tdClass}>
                        <div className="flex gap-2">
                          <button onClick={() => { setEditingProduct(p.id); setProductForm({ name: p.name, description: p.description || "", price: p.price, imageUrl: p.imageUrl || "", categoryId: (p as Product & { categoryId?: number }).categoryId || 0 }); }}
                            className="text-blue-600 hover:text-blue-700 text-xs font-semibold px-3 py-1 rounded border border-blue-200 hover:bg-blue-50 transition-colors">
                            Edit
                          </button>
                          {confirmDeleteId === p.id ? (
                            <div className="flex gap-1">
                              <button onClick={() => handleDeleteProduct(p.id)}
                                className="text-white bg-red-500 hover:bg-red-600 text-xs font-semibold px-3 py-1 rounded transition-colors">
                                Confirm
                              </button>
                              <button onClick={() => setConfirmDeleteId(null)}
                                className="text-slate-600 hover:bg-slate-100 text-xs font-semibold px-2 py-1 rounded transition-colors">
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button onClick={() => setConfirmDeleteId(p.id)}
                              className="text-red-500 hover:text-red-700 text-xs font-semibold px-3 py-1 rounded border border-red-200 hover:bg-red-50 transition-colors">
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══ CATEGORIES TAB ════════════════════════════════════════════════ */}
      {activeTab === "categories" && (
        <div className="flex flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-4">{editingCategory ? "✏️ Edit Category" : "➕ Add Category"}</h3>
            <form onSubmit={handleCategorySubmit} className="flex gap-3">
              <input className={`${input} flex-1`} type="text" placeholder="Category Name *" required
                value={categoryName} onChange={e => setCategoryName(e.target.value)} />
              <button type="submit" className="bg-blue-600 text-white px-5 py-2 rounded-md text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap">
                {editingCategory ? "Update" : "Add Category"}
              </button>
              {editingCategory && (
                <button type="button" onClick={() => { setEditingCategory(null); setCategoryName(""); }}
                  className="px-4 py-2 border border-slate-200 rounded-md text-sm hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
              )}
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thClass}>ID</th>
                  <th className={thClass}>Name</th>
                  <th className={thClass}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className={tdClass}>{c.id}</td>
                    <td className={`${tdClass} font-medium`}>{c.name}</td>
                    <td className={tdClass}>
                      <div className="flex gap-2">
                        <button onClick={() => { setEditingCategory(c.id); setCategoryName(c.name); }}
                          className="text-blue-600 text-xs font-semibold px-3 py-1 rounded border border-blue-200 hover:bg-blue-50 transition-colors">
                          Edit
                        </button>
                        {confirmCategoryDeleteId === c.id ? (
                          <div className="flex gap-1">
                            <button onClick={() => handleDeleteCategory(c.id)}
                              className="text-white bg-red-500 text-xs font-semibold px-3 py-1 rounded transition-colors">Confirm</button>
                            <button onClick={() => setConfirmCategoryDeleteId(null)}
                              className="text-slate-600 text-xs px-2 py-1 rounded hover:bg-slate-100 transition-colors">✕</button>
                          </div>
                        ) : (
                          <button onClick={() => setConfirmCategoryDeleteId(c.id)}
                            className="text-red-500 text-xs font-semibold px-3 py-1 rounded border border-red-200 hover:bg-red-50 transition-colors">Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══ ORDERS TAB ════════════════════════════════════════════════════ */}
      {activeTab === "orders" && (
        <div>
          {ordersError && (
            <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded flex gap-2">
              ⚠️ {ordersError}
            </div>
          )}

          {ordersLoading ? (
            <div className="flex flex-col gap-3">
              {[1,2,3].map(i => <div key={i} className="h-16 bg-slate-200 rounded-lg skeleton-pulse" />)}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-bold text-slate-800">All Orders ({orders.length})</h3>
                <button onClick={loadOrders}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                  ↻ Refresh
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-16 text-slate-500">
                  <span className="text-4xl block mb-3">📋</span>
                  <p>No orders placed yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className={thClass}>Order #</th>
                        <th className={thClass}>Date</th>
                        <th className={thClass}>Customer</th>
                        <th className={thClass}>Total</th>
                        <th className={thClass}>Payment</th>
                        <th className={thClass}>Status</th>
                        <th className={thClass}>Update Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.map(order => {
                        const statusColor = ORDER_STATUS_COLORS[order.status] ?? "#64748b";
                        return (
                          <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                            <td className={`${tdClass} font-bold text-blue-600`}>#{order.id}</td>
                            <td className={tdClass}>
                              {new Date(order.createdAt).toLocaleDateString("en-IN", {
                                day: "numeric", month: "short", year: "numeric"
                              })}
                            </td>
                            <td className={tdClass}>
                              <div className="text-xs text-slate-500">User #{order.userId}</div>
                              <div className="text-xs truncate max-w-[120px]" title={order.address ?? ""}>
                                {order.address ?? "—"}
                              </div>
                            </td>
                            <td className={`${tdClass} font-semibold`}>
                              ₹{order.totalAmount.toLocaleString('en-IN')}
                            </td>
                            <td className={tdClass}>{order.paymentMethod}</td>
                            <td className={tdClass}>
                              <span className="text-xs font-bold text-white px-2.5 py-1 rounded-full"
                                style={{ backgroundColor: statusColor }}>
                                {order.status}
                              </span>
                            </td>
                            <td className={tdClass}>
                              <select
                                value={order.status ?? "Confirmed"}
                                disabled={statusUpdating === order.id}
                                onChange={e => handleStatusChange(order.id, e.target.value)}
                                className="text-xs border border-slate-200 rounded-md px-2 py-1.5 outline-none
                                           focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed
                                           bg-white cursor-pointer"
                              >
                                {ORDER_STATUSES.map(s => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                              {statusUpdating === order.id && (
                                <span className="ml-2 text-xs text-slate-400">Saving…</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
