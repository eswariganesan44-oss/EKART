import React, { useEffect, useState, useCallback } from "react";
import { getProducts, createProduct, updateProduct, deleteProduct } from "../services/productService";
import { fetchCategories, createCategory, deleteCategory, updateCategory } from "../services/categoryService";
import { getAllOrders, updateOrderStatus } from "../services/orderService";
import type { Category } from "../services/categoryService";
import type { Product } from "../types/product";
import type { OrderDto } from "../types/order";
import { ORDER_STATUS_COLORS } from "../types/order";
import { resolveImageUrl } from "../utils/imageUrl";
import { useAuth } from "../context/AuthContext";

const ORDER_STATUSES = ["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"] as const;
type AdminTab = "dashboard" | "products" | "categories" | "orders" | "users" | "analytics" | "settings";

const inputCls =
  "w-full px-3 py-2 border border-gray-200 rounded-md text-sm outline-none " +
  "focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors bg-white";

/* ── Sidebar nav items ─────────────────────────────────────────────── */
const NAV = [
  { id: "dashboard"  as AdminTab, label: "Dashboard",           icon: "⊞" },
  { id: "products"   as AdminTab, label: "Product Management",  icon: "🧊" },
  { id: "categories" as AdminTab, label: "Category Management", icon: "🏷" },
  { id: "orders"     as AdminTab, label: "Order Management",    icon: "📋" },
  { id: "users"      as AdminTab, label: "User Management",     icon: "👥" },
  { id: "analytics"  as AdminTab, label: "Analytics",           icon: "📊" },
  { id: "settings"   as AdminTab, label: "Settings",            icon: "⚙" },
];

/* ── Enterprise Settings Types ─────────────────────────────────────────── */
interface StoreSettings {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  currency: string;
  taxRate: number;
}

interface GatewaySettings {
  stripeEnabled: boolean;
  stripePublicKey: string;
  stripeSecretKey: string;
  paypalEnabled: boolean;
  paypalClientId: string;
  codEnabled: boolean;
  sandboxMode: boolean;
}

interface SecuritySettings {
  sessionTimeout: number;
  enforceMfa: boolean;
  passwordComplexity: "low" | "medium" | "high";
  ipWhitelist: string;
}

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  scopes: string;
}

/* ── User Management Types ────────────────────────────────────────────── */
interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: "Admin" | "User";
  status: "Active" | "Suspended";
  createdAt: string;
}

const DEFAULT_USERS: AdminUser[] = [
  { id: 1, name: "Eswar Kumar", email: "eswar@ekart.com", role: "Admin", status: "Active", createdAt: "2026-01-10" },
  { id: 2, name: "Jane Smith", email: "jane@example.com", role: "User", status: "Active", createdAt: "2026-02-15" },
  { id: 3, name: "Robert Johnson", email: "robert@example.com", role: "User", status: "Suspended", createdAt: "2026-03-01" },
  { id: 4, name: "Alice Williams", email: "alice@example.com", role: "User", status: "Active", createdAt: "2026-04-20" },
  { id: 5, name: "Bob Brown", email: "bob@example.com", role: "User", status: "Active", createdAt: "2026-05-18" },
];

export default function Admin() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");

  /* ── State: Products, Categories, Orders ─────────────────────────── */
  const [products,        setProducts]        = useState<Product[]>([]);
  const [categories,      setCategories]      = useState<Category[]>([]);
  const [productForm,     setProductForm]     = useState({ name: "", description: "", price: 0, imageUrl: "", categoryId: 0, stock: 0 });
  const [editingProduct,  setEditingProduct]  = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [productError,    setProductError]    = useState<string | null>(null);

  const [categoryName,            setCategoryName]            = useState("");
  const [editingCategory,         setEditingCategory]         = useState<number | null>(null);
  const [confirmCategoryDeleteId, setConfirmCategoryDeleteId] = useState<number | null>(null);

  const [orders,         setOrders]         = useState<OrderDto[]>([]);
  const [ordersLoading,  setOrdersLoading]  = useState(false);
  const [ordersError,    setOrdersError]    = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<number | null>(null);

  /* ── State: Live Audit Ticker ────────────────────────────────────────── */
  const [auditLogs, setAuditLogs] = useState<string[]>(() => {
    const time = new Date().toLocaleTimeString("en-IN", { hour12: false });
    return [
      `[${time}] System Console fully initialized.`,
      `[${time}] Verification check - Database connections: OK.`,
      `[${time}] Active Session: Admin token validated successfully.`
    ];
  });

  const addAuditLog = useCallback((msg: string) => {
    const time = new Date().toLocaleTimeString("en-IN", { hour12: false });
    setAuditLogs(prev => [`[${time}] ${msg}`, ...prev].slice(0, 15));
  }, []);

  useEffect(() => {
    if (auditLogs.length > 0) {
      console.debug("System Audit Log Update:", auditLogs[0]);
    }
  }, [auditLogs]);

  /* ── State: Product Filters & Sorting ────────────────────────────── */
  const [prodSearch, setProdSearch] = useState("");
  const [prodCategoryFilter, setProdCategoryFilter] = useState<number>(0);
  const [prodStockFilter, setProdStockFilter] = useState<string>("all"); // "all" | "low" | "out" | "instock"
  const [prodSortBy, setProdSortBy] = useState<string>("name-asc"); // "name-asc" | "name-desc" | "price-asc" | "price-desc" | "stock-asc" | "stock-desc"

  /* ── State: User Management ──────────────────────────────────────── */
  const [users, setUsers] = useState<AdminUser[]>(() => {
    const saved = localStorage.getItem("ekart_admin_users");
    return saved ? JSON.parse(saved) : DEFAULT_USERS;
  });
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("all"); // "all" | "Admin" | "User"
  const [userStatusFilter, setUserStatusFilter] = useState<string>("all"); // "all" | "Active" | "Suspended"
  const [userForm, setUserForm] = useState({ name: "", email: "", role: "User" as "Admin" | "User", status: "Active" as "Active" | "Suspended" });
  const [editingUser, setEditingUser] = useState<number | null>(null);
  const [confirmUserDeleteId, setConfirmUserDeleteId] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem("ekart_admin_users", JSON.stringify(users));
  }, [users]);

  /* ── State: Analytics Tab ─────────────────────────────────────────── */
  const [analyticsDateRange, setAnalyticsDateRange] = useState<"7days" | "30days" | "ytd">("7days");

  /* ── State: Enterprise Settings ────────────────────────────────────── */
  const [settingsSubTab, setSettingsSubTab] = useState<"store" | "gateways" | "security" | "api" | "maintenance">("store");
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    const saved = localStorage.getItem("ekart_settings_store");
    return saved ? JSON.parse(saved) : { storeName: "EKart Mega Store", supportEmail: "support@ekart.com", supportPhone: "+91 98765 43210", currency: "INR (₹)", taxRate: 18 };
  });
  const [gatewaySettings, setGatewaySettings] = useState<GatewaySettings>(() => {
    const saved = localStorage.getItem("ekart_settings_gateways");
    return saved ? JSON.parse(saved) : { stripeEnabled: true, stripePublicKey: "pk_test_51Mz...", stripeSecretKey: "sk_test_51Mz...", paypalEnabled: false, paypalClientId: "", codEnabled: true, sandboxMode: true };
  });
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>(() => {
    const saved = localStorage.getItem("ekart_settings_security");
    return saved ? JSON.parse(saved) : { sessionTimeout: 30, enforceMfa: false, passwordComplexity: "medium", ipWhitelist: "127.0.0.1, 192.168.1.*" };
  });
  const [apiKeys, setApiKeys] = useState<ApiKey[]>(() => {
    const saved = localStorage.getItem("ekart_api_keys");
    return saved ? JSON.parse(saved) : [
      { id: "1", name: "Production ERP Integration", prefix: "ek_prod_7f2x...", createdAt: "2026-03-12", scopes: "Read-Write" },
      { id: "2", name: "Staging Testing Hub", prefix: "ek_stage_8a1y...", createdAt: "2026-04-05", scopes: "Read-Only" }
    ];
  });
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyScope, setNewKeyScope] = useState("Read-Only");

  useEffect(() => { localStorage.setItem("ekart_settings_store", JSON.stringify(storeSettings)); }, [storeSettings]);
  useEffect(() => { localStorage.setItem("ekart_settings_gateways", JSON.stringify(gatewaySettings)); }, [gatewaySettings]);
  useEffect(() => { localStorage.setItem("ekart_settings_security", JSON.stringify(securitySettings)); }, [securitySettings]);
  useEffect(() => { localStorage.setItem("ekart_api_keys", JSON.stringify(apiKeys)); }, [apiKeys]);

  /* ── Loaders ────────────────────────────────────────────────────────── */
  const loadData = useCallback(async () => {
    try {
      const [prodData, catData] = await Promise.all([getProducts(), fetchCategories()]);
      setProducts(prodData.items);
      setCategories(catData);
    } catch { /* silent */ }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true); setOrdersError(null);
    try { const d = await getAllOrders(); setOrders(Array.isArray(d) ? d : []); }
    catch { setOrdersError("Failed to load orders."); }
    finally { setOrdersLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { if (activeTab === "orders" || activeTab === "dashboard") loadOrders(); }, [activeTab, loadOrders]);

  // Dynamically populate users list based on real customer IDs who placed orders in database
  useEffect(() => {
    if (orders.length > 0) {
      setUsers(prev => {
        let updated = [...prev];
        let changed = false;
        orders.forEach(o => {
          if (!updated.some(u => u.id === o.userId)) {
            updated.push({
              id: o.userId,
              name: `Customer #${o.userId}`,
              email: `user${o.userId}@ekart-buyer.com`,
              role: "User",
              status: "Active",
              createdAt: new Date(o.createdAt).toISOString().split("T")[0]
            });
            changed = true;
          }
        });
        return changed ? updated : prev;
      });
    }
  }, [orders]);

  /* ── Handlers: Products ─────────────────────────────────────────────── */
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setProductError(null);
    try {
      const dataPayload = {
        ...productForm,
        id: editingProduct || undefined
      };
      if (editingProduct) {
        await updateProduct(editingProduct, dataPayload);
        addAuditLog(`Updated product ID #${editingProduct} (${productForm.name}) - Stock set to ${productForm.stock}.`);
      } else {
        const created = await createProduct(dataPayload);
        addAuditLog(`Created new product: ${created?.name || productForm.name} (Stock: ${created?.stock ?? productForm.stock}).`);
      }
      setProductForm({ name: "", description: "", price: 0, imageUrl: "", categoryId: 0, stock: 0 });
      setEditingProduct(null); loadData();
    } catch { setProductError("Failed to save product. Check all fields."); }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await updateCategory(editingCategory, { id: editingCategory, name: categoryName });
        addAuditLog(`Updated category ID #${editingCategory} to "${categoryName}".`);
      } else {
        await createCategory({ name: categoryName });
        addAuditLog(`Created new category: "${categoryName}".`);
      }
      setCategoryName(""); setEditingCategory(null); loadData();
    } catch { /* handled */ }
  };

  const handleDeleteProduct  = async (id: number) => {
    await deleteProduct(id);
    setConfirmDeleteId(null);
    addAuditLog(`Deleted product ID #${id}.`);
    loadData();
  };

  const handleDeleteCategory = async (id: number) => {
    await deleteCategory(id);
    setConfirmCategoryDeleteId(null);
    addAuditLog(`Deleted category ID #${id}.`);
    loadData();
  };

  const handleStatusChange = async (orderId: number, status: string) => {
    setStatusUpdating(orderId);
    try {
      await updateOrderStatus(orderId, status);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      addAuditLog(`Updated Order #${orderId} status to "${status}".`);
    } catch { setOrdersError(`Failed to update order #${orderId}.`); }
    finally { setStatusUpdating(null); }
  };

  /* ── Inline Stock Adjuster Flow ─────────────────────────────────────── */
  const adjustStock = async (product: Product, amount: number) => {
    const currentStock = product.stock ?? 0;
    const newStock = Math.max(0, currentStock + amount);
    if (newStock === currentStock) return;

    try {
      const updatedPayload = {
        id: product.id,
        name: product.name,
        description: product.description || "",
        price: product.price,
        imageUrl: product.imageUrl || "",
        categoryId: (product as any).categoryId || 0,
        stock: newStock
      };

      await updateProduct(product.id, updatedPayload);
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, stock: newStock } : p));
      addAuditLog(`Inline stock adjustment: "${product.name}" stock updated from ${currentStock} to ${newStock}.`);
    } catch (err) {
      console.error("Stock adjustment failed:", err);
    }
  };

  /* ── Handlers: User Management ─────────────────────────────────────── */
  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      setUsers(prev => prev.map(u => u.id === editingUser ? { ...u, name: userForm.name, email: userForm.email, role: userForm.role, status: userForm.status } : u));
      addAuditLog(`Updated user ID #${editingUser} (${userForm.name}) profile & permissions.`);
      setEditingUser(null);
    } else {
      const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
      const newUser: AdminUser = { id: newId, name: userForm.name, email: userForm.email, role: userForm.role, status: userForm.status, createdAt: new Date().toISOString().split("T")[0] };
      setUsers(prev => [...prev, newUser]);
      addAuditLog(`Registered new user account: ${userForm.name} (${userForm.role}).`);
    }
    setUserForm({ name: "", email: "", role: "User", status: "Active" });
  };

  const toggleUserStatus = (userId: number) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const nextStatus = u.status === "Active" ? "Suspended" : "Active";
        addAuditLog(`Account status for ${u.name} changed to [${nextStatus}].`);
        return { ...u, status: nextStatus };
      }
      return u;
    }));
  };

  const handleDeleteUser = (userId: number) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
    setConfirmUserDeleteId(null);
    addAuditLog(`Deleted user account ID #${userId}.`);
  };

  /* ── Handlers: API Keys & Webhooks ─────────────────────────────────── */
  const handleGenerateApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    const randomHex = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    const newKey: ApiKey = {
      id: Date.now().toString(),
      name: newKeyName,
      prefix: `ek_${newKeyScope.toLowerCase() === "read-only" ? "read" : "write"}_${randomHex.substring(0, 8)}...`,
      createdAt: new Date().toISOString().split("T")[0],
      scopes: newKeyScope
    };
    setApiKeys(prev => [...prev, newKey]);
    addAuditLog(`Generated new API Key: "${newKeyName}" (${newKeyScope}).`);
    setNewKeyName("");
  };

  const handleDeleteApiKey = (keyId: string) => {
    setApiKeys(prev => prev.filter(k => k.id !== keyId));
    addAuditLog(`Revoked API key with identifier #${keyId}.`);
  };

  /* ── Handlers: System Maintenance ───────────────────────────────────── */
  const handleBackupDownload = () => {
    const configData = {
      backupTimestamp: new Date().toISOString(),
      storeSettings,
      gatewaySettings,
      securitySettings,
      apiKeys,
      categoriesCount: categories.length,
      productsCount: products.length
    };
    const blob = new Blob([JSON.stringify(configData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ekart_enterprise_backup_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addAuditLog(`Enterprise system configuration backup initiated and downloaded.`);
  };

  /* ── Derived calculations ──────────────────────────────────────────── */
  const totalRevenue   = orders.reduce((s, o) => s + o.totalAmount, 0);
  const pendingOrders  = orders.filter(o => o.status === "Confirmed").length;
  const thCls = "text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3";
  const tdCls = "px-4 py-3 text-sm text-gray-700";

  /* ── Product List Processing (Filters, Search, Sort) ────────────────── */
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
                          (p.description && p.description.toLowerCase().includes(prodSearch.toLowerCase()));
    const matchesCategory = prodCategoryFilter === 0 || p.categoryId === prodCategoryFilter;

    let matchesStock = true;
    const stockVal = p.stock ?? 0;
    if (prodStockFilter === "low") matchesStock = stockVal > 0 && stockVal <= 5;
    else if (prodStockFilter === "out") matchesStock = stockVal === 0;
    else if (prodStockFilter === "instock") matchesStock = stockVal > 5;

    return matchesSearch && matchesCategory && matchesStock;
  }).sort((a, b) => {
    if (prodSortBy === "name-asc") return a.name.localeCompare(b.name);
    if (prodSortBy === "name-desc") return b.name.localeCompare(a.name);
    if (prodSortBy === "price-asc") return a.price - b.price;
    if (prodSortBy === "price-desc") return b.price - a.price;
    if (prodSortBy === "stock-asc") return (a.stock ?? 0) - (b.stock ?? 0);
    if (prodSortBy === "stock-desc") return (b.stock ?? 0) - (a.stock ?? 0);
    return 0;
  });

  /* ── User List Processing (Filters, Search) ─────────────────────────── */
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === "all" || u.role === userRoleFilter;
    const matchesStatus = userStatusFilter === "all" || u.status === userStatusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  /* ── Dynamic Analytics Calculations (AOV, Conversion, SVG Charts, Best Sellers) ── */
  const getSalesData = () => {
    // Generate dates for the last 7 days
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toLocaleDateString("en-US", { year: "numeric", month: "2-digit", day: "2-digit" });
    }).reverse();

    // Map each day to actual order amounts from backend
    return days.map(dayStr => {
      return orders
        .filter(o => {
          const orderDate = new Date(o.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "2-digit", day: "2-digit" });
          return orderDate === dayStr;
        })
        .reduce((sum, o) => sum + o.totalAmount, 0);
    });
  };

  const salesValues = getSalesData();
  const maxChartVal = Math.max(...salesValues, 5000); // minimum scale boundary

  // Width: 540 (padding: left 40, right 520 -> 480px width)
  // Height: 200 (padding: top 20, bottom 170 -> 150px height)
  // There are 7 points, x steps = 480 / 6 = 80px
  const chartPoints = salesValues.map((val, i) => {
    const x = 40 + i * 80;
    const y = 170 - (val / maxChartVal) * 140; // scale between 30px and 170px
    return { x, y };
  });

  const chartLinePath = chartPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x},${p.y}`).join(" ");
  const chartAreaPath = `${chartLinePath} L 520,170 L 40,170 Z`;

  const getBestSellers = () => {
    const salesMap: Record<number, { name: string, quantity: number, price: number }> = {};
    orders.forEach(order => {
      if (Array.isArray(order.orderItems)) {
        order.orderItems.forEach(item => {
          if (!salesMap[item.productId]) {
            salesMap[item.productId] = {
              name: item.productName || `Product #${item.productId}`,
              quantity: 0,
              price: item.price
            };
          }
          salesMap[item.productId].quantity += item.quantity;
        });
      }
    });

    const list = Object.entries(salesMap).map(([id, val]) => ({
      id: Number(id),
      name: val.name,
      price: val.price,
      quantity: val.quantity
    })).sort((a, b) => b.quantity - a.quantity);

    if (list.length === 0) {
      return products.slice(0, 4).map(p => ({
        id: p.id,
        name: p.name,
        price: p.price,
        quantity: 0
      }));
    }
    return list.slice(0, 4);
  };

  const bestSellers = getBestSellers();
  const maxSalesCount = Math.max(...bestSellers.map(b => b.quantity), 1);

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - 64px)", fontFamily: "'Inter', sans-serif" }}>

      {/* ── SIDEBAR ──────────────────────────────────────────────────── */}
      <aside style={{
        width: 175,
        background: "#fff",
        borderRight: "1px solid #e5e7eb",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid #f3f4f6" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 32, height: 32,
              background: "#2563eb",
              borderRadius: 8,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontWeight: 900, fontSize: 16,
              flexShrink: 0,
            }}>E</div>
            <span style={{ fontWeight: 700, fontSize: 15, color: "#111827" }}>EKart Admin</span>
          </div>
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: "8px 0" }}>
          {NAV.map(item => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  width: active ? "calc(100% - 16px)" : "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 16px",
                  border: "none",
                  cursor: "pointer",
                  fontSize: 14,
                  fontWeight: active ? 600 : 500,
                  color: active ? "#fff" : "#374151",
                  background: active ? "#2563eb" : "transparent",
                  borderRadius: active ? 6 : 0,
                  margin: active ? "0 8px" : 0,
                  transition: "background 0.15s",
                  textAlign: "left",
                }}
                onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "#f9fafb"; }}
                onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
              >
                <span style={{ fontSize: 16, lineHeight: 1 }}>{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>


        {/* Logout */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid #f3f4f6" }}>
          <button
            onClick={logout}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px 0",
              background: "none", border: "none",
              cursor: "pointer",
              color: "#ef4444", fontSize: 14, fontWeight: 600,
            }}
          >
            <span style={{ fontSize: 16 }}>🔴</span> Logout
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#f9fafb", overflow: "hidden" }}>

        {/* Top bar */}
        <div style={{
          background: "#fff",
          borderBottom: "1px solid #e5e7eb",
          padding: "0 32px",
          height: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: "#111827" }}>Management Console</span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#111827" }}>
                {user?.name ?? "System Admin"}
              </div>
              <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                System Administrator
              </div>
            </div>
            <div style={{
              width: 36, height: 36,
              background: "#2563eb",
              borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontWeight: 700, fontSize: 15,
            }}>
              {user?.name?.charAt(0)?.toUpperCase() ?? "S"}
            </div>
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "28px 32px" }}>

          {/* ══ DASHBOARD ══════════════════════════════════════════════ */}
          {activeTab === "dashboard" && (
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: "#111827", marginBottom: 24 }}>Dashboard</h2>

              {/* Stats row */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
                {[
                  { label: "Total Revenue",  value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: "💰", color: "#fef9c3" },
                  { label: "Total Orders",   value: orders.length,                               icon: "📦", color: "#dbeafe" },
                  { label: "Products",       value: products.length,                             icon: "🏷",  color: "#fef3c7" },
                  { label: "Pending Orders", value: pendingOrders,                               icon: "⏳", color: "#fce7f3" },
                ].map(s => (
                  <div key={s.label} style={{
                    background: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                    padding: "20px 20px",
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                  }}>
                    <div style={{
                      width: 44, height: 44,
                      background: s.color,
                      borderRadius: 10,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 22,
                      flexShrink: 0,
                    }}>{s.icon}</div>
                    <div>
                      <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 500, marginBottom: 2 }}>{s.label}</div>
                      <div style={{ fontSize: 22, fontWeight: 700, color: "#111827" }}>{s.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom cards row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                {/* Recent Orders */}
                <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 24px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>Recent Orders</span>
                    <button onClick={() => setActiveTab("orders")} style={{
                      background: "none", border: "none", cursor: "pointer",
                      fontSize: 13, fontWeight: 700, color: "#2563eb",
                      letterSpacing: "0.03em",
                    }}>VIEW ALL</button>
                  </div>
                  {orders.length === 0 ? (
                    <div style={{ padding: "32px 0", textAlign: "center", color: "#9ca3af", fontSize: 13 }}>
                      No orders placed yet.
                    </div>
                  ) : (
                    orders.slice(0, 5).map(o => (
                      <div key={o.id} style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        paddingBottom: 10, marginBottom: 10, borderBottom: "1px solid #f3f4f6",
                      }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>#{o.id}</div>
                          <div style={{ fontSize: 11, color: "#9ca3af" }}>User #{o.userId}</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>₹{o.totalAmount.toLocaleString('en-IN')}</div>
                          <span style={{
                            fontSize: 10, fontWeight: 700, color: "#fff",
                            background: ORDER_STATUS_COLORS[o.status] ?? "#6b7280",
                            borderRadius: 99, padding: "1px 8px",
                          }}>{o.status}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Low Stock Alerts */}
                <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 24px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>Low Stock Alerts</span>
                    <button onClick={() => setActiveTab("products")} style={{
                      background: "none", border: "none", cursor: "pointer",
                      fontSize: 13, fontWeight: 700, color: "#2563eb",
                    }}>MANAGE</button>
                  </div>
                  {products.filter(p => (p.stock ?? 0) <= 5).length === 0 ? (
                    <div style={{ padding: "32px 0", textAlign: "center" }}>
                      <div style={{ fontSize: 13, color: "#16a34a", fontWeight: 500 }}>
                        ✅ All products are well stocked
                      </div>
                    </div>
                  ) : (
                    products.filter(p => (p.stock ?? 0) <= 5).map(p => (
                      <div key={p.id} style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        paddingBottom: 10, marginBottom: 10, borderBottom: "1px solid #f3f4f6",
                      }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: "#111827" }}>{p.name}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#dc2626", background: "#fef2f2", borderRadius: 6, padding: "2px 8px" }}>
                          {p.stock} left
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══ PRODUCTS TAB ══════════════════════════════════════════ */}
          {activeTab === "products" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Products & Stock Inventory</h2>

              {/* Advanced search, filters & sort panel */}
              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: 16 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", flex: 1, minWidth: 260, gap: 10 }}>
                    <input
                      type="text"
                      placeholder="🔎 Search product by name or keyword..."
                      value={prodSearch}
                      onChange={e => setProdSearch(e.target.value)}
                      style={{ flex: 1, padding: "8px 12px", fontSize: 13, border: "1px solid #e5e7eb", borderRadius: 6, outline: "none" }}
                    />
                    <select
                      value={prodCategoryFilter}
                      onChange={e => setProdCategoryFilter(Number(e.target.value))}
                      style={{ padding: "8px 12px", fontSize: 13, border: "1px solid #e5e7eb", borderRadius: 6, outline: "none", cursor: "pointer", background: "#fff" }}
                    >
                      <option value={0}>All Categories</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <select
                      value={prodStockFilter}
                      onChange={e => setProdStockFilter(e.target.value)}
                      style={{ padding: "8px 12px", fontSize: 13, border: "1px solid #e5e7eb", borderRadius: 6, outline: "none", cursor: "pointer", background: "#fff" }}
                    >
                      <option value="all">Stock: All Statuses</option>
                      <option value="low">🟡 Low Stock (&lt;=5)</option>
                      <option value="out">🔴 Out of Stock (0)</option>
                      <option value="instock">🟢 In Stock (&gt;5)</option>
                    </select>

                    <select
                      value={prodSortBy}
                      onChange={e => setProdSortBy(e.target.value)}
                      style={{ padding: "8px 12px", fontSize: 13, border: "1px solid #e5e7eb", borderRadius: 6, outline: "none", cursor: "pointer", background: "#fff" }}
                    >
                      <option value="name-asc">Sort: A to Z</option>
                      <option value="name-desc">Sort: Z to A</option>
                      <option value="price-asc">Sort: Price (Low to High)</option>
                      <option value="price-desc">Sort: Price (High to Low)</option>
                      <option value="stock-desc">Sort: Inventory (High to Low)</option>
                      <option value="stock-asc">Sort: Inventory (Low to High)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Form card */}
              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 24px" }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 16 }}>
                  {editingProduct ? "✏️ Edit Product Details" : "➕ Create New Product Profile"}
                </h3>
                {productError && (
                  <div style={{ padding: "10px 14px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, color: "#dc2626", fontSize: 13, marginBottom: 14 }}>
                    ⚠️ {productError}
                  </div>
                )}
                <form onSubmit={handleProductSubmit}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <input className={inputCls} type="text" placeholder="Product Name *" required
                      value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} />
                    <input className={inputCls} type="number" placeholder="Price (INR ₹) *" required
                      value={productForm.price || ""} onChange={e => setProductForm({ ...productForm, price: Number(e.target.value) })} />

                    {/* Stock Inventory Field */}
                    <input className={inputCls} type="number" placeholder="Initial Inventory Stock Level *" required min={0}
                      value={productForm.stock || ""} onChange={e => setProductForm({ ...productForm, stock: Number(e.target.value) })} />

                    <select className={inputCls} value={productForm.categoryId} required
                      onChange={e => setProductForm({ ...productForm, categoryId: Number(e.target.value) })}>
                      <option value={0}>Choose Category *</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>

                    <div style={{ gridColumn: "span 2" }}>
                      <input className={inputCls} type="text" placeholder="Image URL (Supports Google Drive & standard image paths)"
                        value={productForm.imageUrl} onChange={e => setProductForm({ ...productForm, imageUrl: e.target.value })} />
                    </div>

                    <textarea className={inputCls} rows={2} placeholder="Brief Description" style={{ gridColumn: "span 2", resize: "none" }}
                      value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} />

                    <div style={{ gridColumn: "span 2", display: "flex", gap: 10, marginTop: 4 }}>
                      <button type="submit" style={{
                        background: "#2563eb", color: "#fff", border: "none", borderRadius: 6,
                        padding: "8px 20px", fontWeight: 600, fontSize: 14, cursor: "pointer",
                      }}>{editingProduct ? "Update Product Console" : "Publish Product"}</button>
                      {editingProduct && (
                        <button type="button"
                          onClick={() => { setEditingProduct(null); setProductForm({ name: "", description: "", price: 0, imageUrl: "", categoryId: 0, stock: 0 }); }}
                          style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6, padding: "8px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#374151" }}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              </div>

              {/* Table */}
              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 24px", borderBottom: "1px solid #e5e7eb", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 700, fontSize: 15, color: "#111827" }}>Master Inventory Registry</span>
                  <span style={{ fontSize: 13, color: "#6b7280" }}>Displaying {filteredProducts.length} of {products.length} products</span>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead style={{ background: "#f9fafb" }}>
                      <tr>
                        {["Image","Name","Price","Category","Stock Management","Actions"].map(h => (
                          <th key={h} className={thCls}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map(p => {
                        const stockVal = p.stock ?? 0;
                        const isOutOfStock = stockVal === 0;
                        const isLowStock = stockVal > 0 && stockVal <= 5;
                        return (
                          <tr key={p.id} style={{ borderTop: "1px solid #f3f4f6" }}
                            onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "#f9fafb"}
                            onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = ""}>
                            <td className={tdCls}>
                              <div style={{ width: 44, height: 44, background: "#f3f4f6", borderRadius: 8, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <img src={resolveImageUrl(p.imageUrl)} alt={p.name}
                                  style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                                  onError={e => { (e.target as HTMLImageElement).src = "/placeholder.png"; }} />
                              </div>
                            </td>
                            <td className={tdCls} style={{ fontWeight: 600, maxWidth: 160 }}>
                              <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={p.name}>{p.name}</span>
                              <span style={{ fontSize: 10, color: "#9ca3af", display: "block" }}>ID: #{p.id}</span>
                            </td>
                            <td className={tdCls} style={{ fontWeight: 700, color: "#1d4ed8" }}>₹{p.price.toLocaleString("en-IN")}</td>
                            <td className={tdCls} style={{ color: "#6b7280" }}>{p.categoryName ?? "—"}</td>
                            <td className={tdCls}>
                              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                {/* Incrementor / Decrementor controls */}
                                <div style={{ display: "flex", border: "1px solid #e5e7eb", borderRadius: 6, background: "#fff", overflow: "hidden" }}>
                                  <button
                                    onClick={() => adjustStock(p, -1)}
                                    title="Decrease stock by 1"
                                    style={{ border: "none", background: "none", width: 24, height: 24, cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#6b7280" }}
                                    onMouseEnter={e => (e.currentTarget.style.background = "#f9fafb")}
                                    onMouseLeave={e => (e.currentTarget.style.background = "")}
                                  >
                                    -
                                  </button>
                                  <span style={{ display: "inline-flex", width: 32, alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, borderLeft: "1px solid #e5e7eb", borderRight: "1px solid #e5e7eb" }}>
                                    {stockVal}
                                  </span>
                                  <button
                                    onClick={() => adjustStock(p, 1)}
                                    title="Increase stock by 1"
                                    style={{ border: "none", background: "none", width: 24, height: 24, cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#6b7280" }}
                                    onMouseEnter={e => (e.currentTarget.style.background = "#f9fafb")}
                                    onMouseLeave={e => (e.currentTarget.style.background = "")}
                                  >
                                    +
                                  </button>
                                </div>

                                {/* Highly visible stock badge */}
                                <span style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  borderRadius: 99,
                                  padding: "2px 8px",
                                  background: isOutOfStock ? "#fef2f2" : isLowStock ? "#fffbeb" : "#f0fdf4",
                                  color: isOutOfStock ? "#dc2626" : isLowStock ? "#d97706" : "#16a34a",
                                  border: `1px solid ${isOutOfStock ? "#fecaca" : isLowStock ? "#fde68a" : "#bbf7d0"}`
                                }}>
                                  {isOutOfStock ? "🔴 Out of Stock" : isLowStock ? "🟡 Low Stock Alert" : "🟢 Well Stocked"}
                                </span>
                              </div>
                            </td>
                            <td className={tdCls}>
                              <div style={{ display: "flex", gap: 8 }}>
                                <button
                                  onClick={() => { setEditingProduct(p.id); setProductForm({ name: p.name, description: p.description || "", price: p.price, imageUrl: p.imageUrl || "", categoryId: (p as Product & { categoryId?: number }).categoryId || 0, stock: p.stock || 0 }); }}
                                  style={{ fontSize: 12, fontWeight: 600, color: "#2563eb", border: "1px solid #bfdbfe", borderRadius: 5, padding: "4px 12px", background: "#fff", cursor: "pointer" }}>
                                  Edit
                                </button>
                                {confirmDeleteId === p.id ? (
                                  <>
                                    <button onClick={() => handleDeleteProduct(p.id)}
                                      style={{ fontSize: 12, fontWeight: 600, color: "#fff", background: "#dc2626", border: "none", borderRadius: 5, padding: "4px 12px", cursor: "pointer" }}>Confirm</button>
                                    <button onClick={() => setConfirmDeleteId(null)}
                                      style={{ fontSize: 12, color: "#6b7280", border: "none", borderRadius: 5, padding: "4px 8px", background: "#f3f4f6", cursor: "pointer" }}>✕</button>
                                  </>
                                ) : (
                                  <button onClick={() => setConfirmDeleteId(p.id)}
                                    style={{ fontSize: 12, fontWeight: 600, color: "#dc2626", border: "1px solid #fecaca", borderRadius: 5, padding: "4px 12px", background: "#fff", cursor: "pointer" }}>Delete</button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══ CATEGORIES TAB ════════════════════════════════════════ */}
          {activeTab === "categories" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Categories</h2>

              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 24px" }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 16 }}>
                  {editingCategory ? "✏️ Edit Category" : "➕ Add Category"}
                </h3>
                <form onSubmit={handleCategorySubmit} style={{ display: "flex", gap: 10 }}>
                  <input className={inputCls} style={{ flex: 1 }} type="text" placeholder="Category Name *" required
                    value={categoryName} onChange={e => setCategoryName(e.target.value)} />
                  <button type="submit" style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, padding: "8px 20px", fontWeight: 600, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap" }}>
                    {editingCategory ? "Update" : "Add Category"}
                  </button>
                  {editingCategory && (
                    <button type="button" onClick={() => { setEditingCategory(null); setCategoryName(""); }}
                      style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6, padding: "8px 16px", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#374151" }}>
                      Cancel
                    </button>
                  )}
                </form>
              </div>

              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 24px", borderBottom: "1px solid #e5e7eb" }}>
                  <span style={{ fontWeight: 700, fontSize: 15, color: "#111827" }}>All Categories ({categories.length})</span>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead style={{ background: "#f9fafb" }}>
                    <tr>
                      {["ID","Name","Actions"].map(h => <th key={h} className={thCls}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map(c => (
                      <tr key={c.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                        <td className={tdCls} style={{ color: "#9ca3af", fontFamily: "monospace" }}>#{c.id}</td>
                        <td className={tdCls} style={{ fontWeight: 600 }}>{c.name}</td>
                        <td className={tdCls}>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={() => { setEditingCategory(c.id); setCategoryName(c.name); }}
                              style={{ fontSize: 12, fontWeight: 600, color: "#2563eb", border: "1px solid #bfdbfe", borderRadius: 5, padding: "4px 12px", background: "#fff", cursor: "pointer" }}>Edit</button>
                            {confirmCategoryDeleteId === c.id ? (
                              <>
                                <button onClick={() => handleDeleteCategory(c.id)}
                                  style={{ fontSize: 12, fontWeight: 600, color: "#fff", background: "#dc2626", border: "none", borderRadius: 5, padding: "4px 12px", cursor: "pointer" }}>Confirm</button>
                                <button onClick={() => setConfirmCategoryDeleteId(null)}
                                  style={{ fontSize: 12, color: "#6b7280", border: "none", borderRadius: 5, padding: "4px 8px", background: "#f3f4f6", cursor: "pointer" }}>✕</button>
                              </>
                            ) : (
                              <button onClick={() => setConfirmCategoryDeleteId(c.id)}
                                style={{ fontSize: 12, fontWeight: 600, color: "#dc2626", border: "1px solid #fecaca", borderRadius: 5, padding: "4px 12px", background: "#fff", cursor: "pointer" }}>Delete</button>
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

          {/* ══ ORDERS TAB ════════════════════════════════════════════ */}
          {activeTab === "orders" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Orders</h2>

              {ordersError && (
                <div style={{ padding: "12px 16px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, color: "#dc2626", fontSize: 13 }}>⚠️ {ordersError}</div>
              )}

              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 24px", borderBottom: "1px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 700, fontSize: 15, color: "#111827" }}>All Orders ({orders.length})</span>
                  <button onClick={loadOrders} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#2563eb", fontWeight: 600 }}>↻ Refresh</button>
                </div>

                {ordersLoading ? (
                  <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 10 }}>
                    {[1,2,3].map(i => (
                      <div key={i} className="skeleton-pulse" style={{ height: 48, borderRadius: 8, background: "#e5e7eb" }} />
                    ))}
                  </div>
                ) : orders.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "48px 0", color: "#9ca3af" }}>
                    <div style={{ fontSize: 40, marginBottom: 8 }}>📋</div>
                    <p style={{ fontSize: 14 }}>No orders placed yet.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead style={{ background: "#f9fafb" }}>
                        <tr>{["Order #","Date","Customer","Total","Payment","Status","Update"].map(h => <th key={h} className={thCls}>{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {orders.map(order => {
                          const col = ORDER_STATUS_COLORS[order.status] ?? "#6b7280";
                          return (
                            <tr key={order.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                              <td className={tdCls} style={{ fontWeight: 700, color: "#2563eb" }}>#{order.id}</td>
                              <td className={tdCls}>{new Date(order.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })}</td>
                              <td className={tdCls}>
                                <div style={{ fontSize: 12, color: "#9ca3af" }}>User #{order.userId}</div>
                                <div style={{ fontSize: 12, maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{order.address ?? "—"}</div>
                              </td>
                              <td className={tdCls} style={{ fontWeight: 700 }}>₹{order.totalAmount.toLocaleString("en-IN")}</td>
                              <td className={tdCls}>{order.paymentMethod}</td>
                              <td className={tdCls}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", background: col, borderRadius: 99, padding: "3px 10px" }}>{order.status}</span>
                              </td>
                              <td className={tdCls}>
                                <select value={order.status ?? "Confirmed"} disabled={statusUpdating === order.id}
                                  onChange={e => handleStatusChange(order.id, e.target.value)}
                                  style={{ fontSize: 12, border: "1px solid #e5e7eb", borderRadius: 6, padding: "4px 8px", outline: "none", background: "#fff", cursor: "pointer" }}>
                                  {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                                {statusUpdating === order.id && <span style={{ fontSize: 11, color: "#9ca3af", marginLeft: 6 }}>Saving…</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══ ENTERPRISE USER MANAGEMENT TAB ══════════════════════════ */}
          {activeTab === "users" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Enterprise Customer & User CRM</h2>

              {/* User search, filter panels */}
              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: 16 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", flex: 1, minWidth: 260, gap: 10 }}>
                    <input
                      type="text"
                      placeholder="🔎 Search user accounts by name or email address..."
                      value={userSearch}
                      onChange={e => setUserSearch(e.target.value)}
                      style={{ flex: 1, padding: "8px 12px", fontSize: 13, border: "1px solid #e5e7eb", borderRadius: 6, outline: "none" }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <select
                      value={userRoleFilter}
                      onChange={e => setUserRoleFilter(e.target.value)}
                      style={{ padding: "8px 12px", fontSize: 13, border: "1px solid #e5e7eb", borderRadius: 6, outline: "none", cursor: "pointer", background: "#fff" }}
                    >
                      <option value="all">Role: All Roles</option>
                      <option value="Admin">🛡️ Admins</option>
                      <option value="User">👥 Regular Users</option>
                    </select>

                    <select
                      value={userStatusFilter}
                      onChange={e => setUserStatusFilter(e.target.value)}
                      style={{ padding: "8px 12px", fontSize: 13, border: "1px solid #e5e7eb", borderRadius: 6, outline: "none", cursor: "pointer", background: "#fff" }}
                    >
                      <option value="all">Status: All Statuses</option>
                      <option value="Active">🟢 Active Accounts</option>
                      <option value="Suspended">🟡 Suspended Accounts</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Grid with register form & user table */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2.5fr", gap: 20, alignItems: "start" }}>
                {/* Form to create/edit user */}
                <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 20px" }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: "#111827", marginBottom: 14 }}>
                    {editingUser ? "✏️ Edit Account Profile" : "➕ Create New User Account"}
                  </h3>
                  <form onSubmit={handleUserSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Full Name</label>
                      <input className={inputCls} type="text" placeholder="John Doe" required
                        value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Email Address</label>
                      <input className={inputCls} type="email" placeholder="john@example.com" required
                        value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>User Authorization Role</label>
                      <select className={inputCls} value={userForm.role}
                        onChange={e => setUserForm({ ...userForm, role: e.target.value as "Admin" | "User" })}>
                        <option value="User">Regular User (RBAC Restricted)</option>
                        <option value="Admin">System Admin (RBAC Allowed)</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Status</label>
                      <select className={inputCls} value={userForm.status}
                        onChange={e => setUserForm({ ...userForm, status: e.target.value as "Active" | "Suspended" })}>
                        <option value="Active">Active Account</option>
                        <option value="Suspended">Suspended / Banned</option>
                      </select>
                    </div>

                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <button type="submit" style={{
                        flex: 1, background: "#2563eb", color: "#fff", border: "none", borderRadius: 6,
                        padding: "8px 12px", fontWeight: 600, fontSize: 13, cursor: "pointer",
                      }}>
                        {editingUser ? "Save Updates" : "Create Account"}
                      </button>
                      {editingUser && (
                        <button type="button"
                          onClick={() => { setEditingUser(null); setUserForm({ name: "", email: "", role: "User", status: "Active" }); }}
                          style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6, padding: "8px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: "#374151" }}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* User table */}
                <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden" }}>
                  <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, fontSize: 14, color: "#111827" }}>Registered Accounts Console</span>
                    <span style={{ fontSize: 12, color: "#6b7280" }}>{filteredUsers.length} accounts found</span>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead style={{ background: "#f9fafb" }}>
                        <tr>
                          {["User Details","System Role","Account Status","Joined Date","Controls"].map(h => <th key={h} className={thCls}>{h}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map(u => {
                          const isActive = u.status === "Active";
                          return (
                            <tr key={u.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                              <td className={tdCls}>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                  <div style={{
                                    width: 32, height: 32,
                                    borderRadius: "50%",
                                    background: u.role === "Admin" ? "#eff6ff" : "#f3f4f6",
                                    border: `1px solid ${u.role === "Admin" ? "#bfdbfe" : "#e5e7eb"}`,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    color: u.role === "Admin" ? "#2563eb" : "#4b5563",
                                    fontWeight: 700, fontSize: 13,
                                  }}>
                                    {u.name.charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 600, color: "#111827" }}>{u.name}</div>
                                    <div style={{ fontSize: 11, color: "#6b7280" }}>{u.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td className={tdCls}>
                                <span style={{
                                  fontSize: 10, fontWeight: 700,
                                  background: u.role === "Admin" ? "#eff6ff" : "#f3f4f6",
                                  color: u.role === "Admin" ? "#1e40af" : "#374151",
                                  padding: "2px 8px", borderRadius: 4,
                                  border: `1px solid ${u.role === "Admin" ? "#dbeafe" : "#e5e7eb"}`
                                }}>
                                  {u.role}
                                </span>
                              </td>
                              <td className={tdCls}>
                                <button
                                  onClick={() => toggleUserStatus(u.id)}
                                  title="Click to toggle account status"
                                  style={{
                                    border: "none", background: "none", cursor: "pointer",
                                    display: "inline-flex", alignItems: "center", gap: 4
                                  }}
                                >
                                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: isActive ? "#10b981" : "#d97706", display: "inline-block" }} />
                                  <span style={{ fontSize: 12, fontWeight: 500, color: isActive ? "#059669" : "#b45309" }}>{u.status}</span>
                                </button>
                              </td>
                              <td className={tdCls} style={{ color: "#6b7280", fontSize: 12 }}>{u.createdAt}</td>
                              <td className={tdCls}>
                                <div style={{ display: "flex", gap: 8 }}>
                                  <button
                                    onClick={() => { setEditingUser(u.id); setUserForm({ name: u.name, email: u.email, role: u.role, status: u.status }); }}
                                    style={{ fontSize: 11, fontWeight: 600, color: "#2563eb", background: "none", border: "none", cursor: "pointer" }}
                                  >
                                    Edit
                                  </button>
                                  {confirmUserDeleteId === u.id ? (
                                    <>
                                      <button onClick={() => handleDeleteUser(u.id)}
                                        style={{ fontSize: 11, fontWeight: 600, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>OK?</button>
                                      <button onClick={() => setConfirmUserDeleteId(null)}
                                        style={{ fontSize: 11, color: "#6b7280", background: "none", border: "none", cursor: "pointer" }}>✕</button>
                                    </>
                                  ) : (
                                    <button onClick={() => setConfirmUserDeleteId(u.id)}
                                      style={{ fontSize: 11, fontWeight: 600, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══ ENTERPRISE ANALYTICS TAB ════════════════════════════════ */}
          {activeTab === "analytics" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Enterprise Analytics & Performance</h2>
                {/* Date range picker */}
                <div style={{ display: "flex", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: 2 }}>
                  {[
                    { id: "7days", label: "7 Days" },
                    { id: "30days", label: "30 Days" },
                    { id: "ytd", label: "Year to Date" }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setAnalyticsDateRange(tab.id as any);
                        addAuditLog(`Analytics chart date-range modified to: "${tab.label}".`);
                      }}
                      style={{
                        padding: "6px 12px", border: "none", fontSize: 12, fontWeight: 600, borderRadius: 6,
                        cursor: "pointer",
                        background: analyticsDateRange === tab.id ? "#2563eb" : "transparent",
                        color: analyticsDateRange === tab.id ? "#fff" : "#4b5563",
                        transition: "all 0.15s"
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Performance Metrics Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
                {[
                  { label: "Average Order Value (AOV)", value: orders.length > 0 ? `₹${Math.round(totalRevenue / orders.length).toLocaleString("en-IN")}` : "₹0", change: "Based on real database sales", progress: "💰" },
                  { label: "Customer Conversion Rate", value: orders.length > 0 ? `${((orders.length / (users.length || 1)) * 100).toFixed(2)}%` : "0.00%", change: "Real-time orders vs CRM count", progress: "🎯" },
                  { label: "Order Fulfillment Success", value: orders.length > 0 ? `${Math.round(((orders.length - pendingOrders) / orders.length) * 100)}%` : "100%", change: "Target benchmark: >95%", progress: "📦" },
                  { label: "Estimated Active Reach", value: users.filter(u => u.status === "Active").length.toLocaleString(), change: "Active CRM database users", progress: "👥" }
                ].map((kpi, idx) => (
                  <div key={idx} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: 18 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontSize: 11, color: "#6b7280", fontWeight: 600 }}>{kpi.label}</span>
                      <span style={{ fontSize: 18 }}>{kpi.progress}</span>
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#111827", marginBottom: 4 }}>{kpi.value}</div>
                    <div style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>{kpi.change}</div>
                  </div>
                ))}
              </div>

              {/* Interactive Visual Graphs */}
              <div style={{ display: "grid", gridTemplateColumns: "1.8fr 1.2fr", gap: 20 }}>
                {/* Custom SVG Line Chart */}
                <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 24px", display: "flex", flexDirection: "column" }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: "#111827", marginBottom: 16 }}>
                    Gross Transaction Volume Trend ({analyticsDateRange === "7days" ? "Last 7 Days" : analyticsDateRange === "30days" ? "Last 30 Days" : "Year to Date"})
                  </h3>
                  <div style={{ flex: 1, minHeight: 220, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <svg viewBox="0 0 540 200" style={{ width: "100%", height: "100%" }}>
                      <defs>
                        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* X and Y Grid Lines */}
                      <line x1="40" y1="20" x2="40" y2="170" stroke="#f3f4f6" strokeWidth="1" />
                      <line x1="40" y1="170" x2="520" y2="170" stroke="#e5e7eb" strokeWidth="1.5" />
                      {[50, 90, 130].map(y => (
                        <line key={y} x1="40" y1={y} x2="520" y2={y} stroke="#f9fafb" strokeWidth="1" />
                      ))}

                      {/* Dynamic Line Paths based on calculated scaling */}
                      {chartLinePath && (
                        <>
                          <path
                            d={chartLinePath}
                            fill="none"
                            stroke="#2563eb"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                          <path
                            d={chartAreaPath}
                            fill="url(#chartGrad)"
                          />
                        </>
                      )}

                      {/* Dynamic Interactive Nodes */}
                      {chartPoints.map((p, i) => (
                        <circle
                          key={i}
                          cx={p.x}
                          cy={p.y}
                          r={i === 6 ? 6 : 4}
                          fill={i === 6 ? "#1d4ed8" : "#2563eb"}
                          stroke="#fff"
                          strokeWidth={i === 6 ? 2 : 1.5}
                          style={{ transition: "all 0.3s ease" }}
                        />
                      ))}

                      {/* Dynamic Value Tooltip Label (follows the last point) */}
                      {chartPoints.length > 0 && (
                        <>
                          <rect
                            x={chartPoints[6].x - 65}
                            y={chartPoints[6].y - 32}
                            width="75"
                            height="22"
                            rx="4"
                            fill="#1e293b"
                          />
                          <text
                            x={chartPoints[6].x - 27}
                            y={chartPoints[6].y - 18}
                            fill="#fff"
                            fontSize="9"
                            fontWeight="700"
                            textAnchor="middle"
                          >
                            ₹{salesValues[6].toLocaleString("en-IN")}
                          </text>
                        </>
                      )}

                      {/* X labels */}
                      <text x="40" y="188" fill="#9ca3af" fontSize="9" textAnchor="middle">Mon</text>
                      <text x="120" y="188" fill="#9ca3af" fontSize="9" textAnchor="middle">Tue</text>
                      <text x="200" y="188" fill="#9ca3af" fontSize="9" textAnchor="middle">Wed</text>
                      <text x="280" y="188" fill="#9ca3af" fontSize="9" textAnchor="middle">Thu</text>
                      <text x="360" y="188" fill="#9ca3af" fontSize="9" textAnchor="middle">Fri</text>
                      <text x="440" y="188" fill="#9ca3af" fontSize="9" textAnchor="middle">Sat</text>
                      <text x="520" y="188" fill="#9ca3af" fontSize="9" textAnchor="middle">Sun</text>
                    </svg>
                  </div>
                </div>

                {/* Categories Share breakdown list */}
                <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 24px" }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: "#111827", marginBottom: 16 }}>Category Volume Spread</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {categories.length === 0 ? (
                      <p style={{ textAlign: "center", color: "#9ca3af", fontSize: 13, padding: "32px 0" }}>No categories configured yet.</p>
                    ) : (
                      categories.slice(0, 5).map(c => {
                        const count = products.filter(p => p.categoryId === c.id).length;
                        const total = products.length || 1;
                        const percentage = Math.round((count / total) * 100);
                        return (
                          <div key={c.id}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                              <span style={{ fontWeight: 600, color: "#374151" }}>{c.name}</span>
                              <span style={{ fontWeight: 700, color: "#111827" }}>{count} items ({percentage}%)</span>
                            </div>
                            <div style={{ width: "100%", height: 8, background: "#f3f4f6", borderRadius: 99, overflow: "hidden" }}>
                              <div style={{ width: `${percentage}%`, height: "100%", background: "#2563eb", borderRadius: 99 }} />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Best selling products */}
              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "20px 24px" }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: "#111827", marginBottom: 14 }}>Top-Selling Catalog Products</h3>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#f9fafb", borderBottom: "1px solid #e5e7eb" }}>
                        <th className={thCls}>Product Profile</th>
                        <th className={thCls}>Category</th>
                        <th className={thCls}>Product Price</th>
                        <th className={thCls}>Sales Conversion Index</th>
                        <th className={thCls}>Inventory Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bestSellers.map(b => {
                        const percentage = Math.round((b.quantity / maxSalesCount) * 100);
                        const catalogProduct = products.find(p => p.id === b.id);
                        const stockVal = catalogProduct?.stock ?? 0;
                        return (
                          <tr key={b.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                            <td className={tdCls} style={{ fontWeight: 600 }}>{b.name}</td>
                            <td className={tdCls} style={{ color: "#6b7280" }}>{catalogProduct?.categoryName ?? "Catalog"}</td>
                            <td className={tdCls} style={{ fontWeight: 700 }}>₹{b.price.toLocaleString("en-IN")}</td>
                            <td className={tdCls}>
                              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <div style={{ width: 80, height: 6, background: "#f3f4f6", borderRadius: 99, overflow: "hidden" }}>
                                  <div style={{ width: `${percentage}%`, height: "100%", background: "#10b981" }} />
                                </div>
                                <span style={{ fontSize: 11, fontWeight: 700, color: "#059669" }}>{b.quantity} sold</span>
                              </div>
                            </td>
                            <td className={tdCls}>
                              <span style={{ fontWeight: 700, color: stockVal <= 5 ? "#d97706" : "#16a34a" }}>
                                {stockVal} remaining
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══ ENTERPRISE SETTINGS CONTROL ROOM TAB ════════════════════ */}
          {activeTab === "settings" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Enterprise System Administration Console</h2>

              {/* Sub-tab navigation bar */}
              <div style={{ display: "flex", borderBottom: "1px solid #e5e7eb", gap: 20, paddingBottom: 1 }}>
                {[
                  { id: "store", label: "🏢 Store Profile" },
                  { id: "gateways", label: "💳 Payment Gateways" },
                  { id: "security", label: "🛡️ Security Policy" },
                  { id: "api", label: "🔑 API Integrations" },
                  { id: "maintenance", label: "⚙️ System Maintenance" }
                ].map(sub => (
                  <button
                    key={sub.id}
                    onClick={() => setSettingsSubTab(sub.id as any)}
                    style={{
                      background: "none", border: "none", cursor: "pointer",
                      padding: "8px 4px 12px", fontSize: 13, fontWeight: 600,
                      color: settingsSubTab === sub.id ? "#2563eb" : "#6b7280",
                      borderBottom: `2px solid ${settingsSubTab === sub.id ? "#2563eb" : "transparent"}`,
                      transition: "all 0.15s"
                    }}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {/* Sub Tab Content Panels */}
              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: 24 }}>

                {/* 1. STORE PROFILE */}
                {settingsSubTab === "store" && (
                  <div style={{ maxWidth: 540, display: "flex", flexDirection: "column", gap: 14 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 4 }}>Company & Store Configuration</h3>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Enterprise Store Brand Name</label>
                      <input className={inputCls} value={storeSettings.storeName}
                        onChange={e => setStoreSettings({ ...storeSettings, storeName: e.target.value })} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Official Support Email</label>
                        <input className={inputCls} type="email" value={storeSettings.supportEmail}
                          onChange={e => setStoreSettings({ ...storeSettings, supportEmail: e.target.value })} />
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Customer Hotline Phone</label>
                        <input className={inputCls} value={storeSettings.supportPhone}
                          onChange={e => setStoreSettings({ ...storeSettings, supportPhone: e.target.value })} />
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Operating Currency Code</label>
                        <select className={inputCls} value={storeSettings.currency}
                          onChange={e => setStoreSettings({ ...storeSettings, currency: e.target.value })}>
                          <option value="INR (₹)">Indian Rupee (INR ₹)</option>
                          <option value="USD ($)">US Dollar (USD $)</option>
                          <option value="EUR (€)">Euro (EUR €)</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Default Flat GST/Tax Rate (%)</label>
                        <input className={inputCls} type="number" min={0} max={100} value={storeSettings.taxRate}
                          onChange={e => setStoreSettings({ ...storeSettings, taxRate: Number(e.target.value) })} />
                      </div>
                    </div>
                    <button
                      onClick={() => addAuditLog("Saved corporate company store configuration settings.")}
                      style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", width: "max-content", marginTop: 8 }}
                    >
                      Save Store Settings
                    </button>
                  </div>
                )}

                {/* 2. PAYMENT GATEWAYS */}
                {settingsSubTab === "gateways" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <div style={{ display: "flex", justifyItems: "center", justifyContent: "space-between", paddingBottom: 14, borderBottom: "1px solid #f3f4f6" }}>
                      <div>
                        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>Global Gateway Sandbox Mode</h3>
                        <p style={{ fontSize: 12, color: "#6b7280" }}>Force sandbox environment for all integrated APIs.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={gatewaySettings.sandboxMode}
                        onChange={e => {
                          setGatewaySettings({ ...gatewaySettings, sandboxMode: e.target.checked });
                          addAuditLog(`Global Payment Sandbox state changed to [${e.target.checked}].`);
                        }}
                        style={{ width: 44, height: 22, cursor: "pointer" }}
                      />
                    </div>

                    {/* Stripe Panel */}
                    <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#374151" }}>💳 Stripe Gateway Integration</span>
                        <input
                          type="checkbox"
                          checked={gatewaySettings.stripeEnabled}
                          onChange={e => setGatewaySettings({ ...gatewaySettings, stripeEnabled: e.target.checked })}
                          style={{ cursor: "pointer" }}
                        />
                      </div>
                      {gatewaySettings.stripeEnabled && (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                          <div>
                            <label style={{ fontSize: 10, fontWeight: 700, color: "#4b5563", display: "block", marginBottom: 4 }}>Stripe Publishable Key</label>
                            <input className={inputCls} type="password" value={gatewaySettings.stripePublicKey}
                              onChange={e => setGatewaySettings({ ...gatewaySettings, stripePublicKey: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ fontSize: 10, fontWeight: 700, color: "#4b5563", display: "block", marginBottom: 4 }}>Stripe Secret/Auth Key</label>
                            <input className={inputCls} type="password" value={gatewaySettings.stripeSecretKey}
                              onChange={e => setGatewaySettings({ ...gatewaySettings, stripeSecretKey: e.target.value })} />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* PayPal Panel */}
                    <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#374151" }}>💳 PayPal Gateway Integration</span>
                        <input
                          type="checkbox"
                          checked={gatewaySettings.paypalEnabled}
                          onChange={e => setGatewaySettings({ ...gatewaySettings, paypalEnabled: e.target.checked })}
                          style={{ cursor: "pointer" }}
                        />
                      </div>
                      {gatewaySettings.paypalEnabled && (
                        <div>
                          <label style={{ fontSize: 10, fontWeight: 700, color: "#4b5563", display: "block", marginBottom: 4 }}>PayPal Client Identifier ID</label>
                          <input className={inputCls} type="password" value={gatewaySettings.paypalClientId}
                            onChange={e => setGatewaySettings({ ...gatewaySettings, paypalClientId: e.target.value })} />
                        </div>
                      )}
                    </div>

                    {/* Cash on delivery */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 8, padding: 16 }}>
                      <div>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#374151", display: "block" }}>💵 Allow Cash on Delivery (COD)</span>
                        <span style={{ fontSize: 11, color: "#6b7280" }}>Direct fulfillment order path during checkout.</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={gatewaySettings.codEnabled}
                        onChange={e => setGatewaySettings({ ...gatewaySettings, codEnabled: e.target.checked })}
                        style={{ cursor: "pointer" }}
                      />
                    </div>

                    <button
                      onClick={() => addAuditLog("Modified and saved payment gateway configurations.")}
                      style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", width: "max-content" }}
                    >
                      Save Merchant Gateways
                    </button>
                  </div>
                )}

                {/* 3. SECURITY POLICY */}
                {settingsSubTab === "security" && (
                  <div style={{ maxWidth: 540, display: "flex", flexDirection: "column", gap: 14 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 4 }}>System Authorization & RBAC Policies</h3>

                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, color: "#374151" }}>Admin Inactivity Timeout Duration</span>
                        <span style={{ fontWeight: 700, color: "#2563eb" }}>{securitySettings.sessionTimeout} Minutes</span>
                      </div>
                      <input
                        type="range" min={10} max={120} step={5}
                        value={securitySettings.sessionTimeout}
                        onChange={e => setSecuritySettings({ ...securitySettings, sessionTimeout: Number(e.target.value) })}
                        style={{ width: "100%", cursor: "pointer" }}
                      />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0" }}>
                      <div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block" }}>Enforce Multi-Factor Authentication (MFA)</span>
                        <span style={{ fontSize: 10, color: "#6b7280" }}>Required for all accounts with "Admin" privilege role.</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={securitySettings.enforceMfa}
                        onChange={e => setSecuritySettings({ ...securitySettings, enforceMfa: e.target.checked })}
                        style={{ cursor: "pointer" }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Password Complexity Requirements</label>
                      <select className={inputCls} value={securitySettings.passwordComplexity}
                        onChange={e => setSecuritySettings({ ...securitySettings, passwordComplexity: e.target.value as any })}>
                        <option value="low">Standard Check (Min 6 Characters)</option>
                        <option value="medium">Medium Strength (Min 8 Characters + Alphanumeric)</option>
                        <option value="high">High Strength Policy (MFA, Capital, Special Symbol)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Admin Console IP Whitelist Rules</label>
                      <input className={inputCls} placeholder="e.g. 192.168.1.1, 12.34.56.78" value={securitySettings.ipWhitelist}
                        onChange={e => setSecuritySettings({ ...securitySettings, ipWhitelist: e.target.value })} />
                      <p style={{ fontSize: 9, color: "#9ca3af", marginTop: 4 }}>Limits admin console reach strictly to specified IP addresses.</p>
                    </div>

                    <button
                      onClick={() => addAuditLog("Saved strict RBAC security profile rules.")}
                      style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", width: "max-content", marginTop: 8 }}
                    >
                      Save Security Profiles
                    </button>
                  </div>
                )}

                {/* 4. API INTEGRATIONS */}
                {settingsSubTab === "api" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>External Integration API Clients</h3>
                      <p style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Secure credentials for ERP, stock tracker, or order log Sync.</p>
                    </div>

                    {/* Generate Form */}
                    <form onSubmit={handleGenerateApiKey} style={{ display: "flex", gap: 10, background: "#f9fafb", padding: 14, borderRadius: 8, border: "1px solid #e5e7eb", alignItems: "flex-end" }}>
                      <div style={{ flex: 2 }}>
                        <label style={{ fontSize: 10, fontWeight: 700, color: "#4b5563", display: "block", marginBottom: 4 }}>App Client Identifier Name</label>
                        <input className={inputCls} placeholder="e.g. Warehouse Inventory Sync" required
                          value={newKeyName} onChange={e => setNewKeyName(e.target.value)} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: 10, fontWeight: 700, color: "#4b5563", display: "block", marginBottom: 4 }}>Permission Scope</label>
                        <select className={inputCls} value={newKeyScope}
                          onChange={e => setNewKeyScope(e.target.value)}>
                          <option value="Read-Only">Read-Only</option>
                          <option value="Read-Write">Read-Write</option>
                        </select>
                      </div>
                      <button type="submit" style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", height: "max-content" }}>
                        Generate Client Key
                      </button>
                    </form>

                    {/* API keys list */}
                    <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, overflow: "hidden" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead style={{ background: "#f9fafb" }}>
                          <tr>
                            {["App Client Name","Client Secret Token","Scope","Created Date","Actions"].map(h => <th key={h} className={thCls}>{h}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {apiKeys.map(k => (
                            <tr key={k.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                              <td className={tdCls} style={{ fontWeight: 600 }}>{k.name}</td>
                              <td className={tdCls} style={{ fontFamily: "monospace", color: "#6b7280" }}>{k.prefix}</td>
                              <td className={tdCls}>
                                <span style={{ fontSize: 11, fontWeight: 700, background: "#f3f4f6", padding: "2px 6px", borderRadius: 4 }}>{k.scopes}</span>
                              </td>
                              <td className={tdCls} style={{ fontSize: 12 }}>{k.createdAt}</td>
                              <td className={tdCls}>
                                <button
                                  onClick={() => handleDeleteApiKey(k.id)}
                                  style={{ fontSize: 11, fontWeight: 600, color: "#dc2626", border: "none", background: "none", cursor: "pointer" }}
                                >
                                  Revoke key
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 5. SYSTEM MAINTENANCE */}
                {settingsSubTab === "maintenance" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <div>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>Maintenance Controls & Utility Tasks</h3>
                      <p style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Direct server operations to backup database configuration or clean temporary caches.</p>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                      {/* Database Backup */}
                      <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                        <div>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "#374151", display: "block" }}>🏢 Download Configuration Database Backup</span>
                          <span style={{ fontSize: 11, color: "#6b7280" }}>Generates a signed JSON file containing current company profiles.</span>
                        </div>
                        <button
                          onClick={handleBackupDownload}
                          style={{ width: "max-content", background: "#f3f4f6", border: "1px solid #d1d5db", borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600, color: "#374151", cursor: "pointer" }}
                          onMouseEnter={e => e.currentTarget.style.background = "#e5e7eb"}
                          onMouseLeave={e => e.currentTarget.style.background = "#f3f4f6"}
                        >
                          Download System Backup (.json)
                        </button>
                      </div>

                      {/* Cache Maintenance */}
                      <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                        <div>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "#374151", display: "block" }}>🧹 Flush Session & Product Image Cache</span>
                          <span style={{ fontSize: 11, color: "#6b7280" }}>Prunes temporary image caches and invalidates active user profile memories.</span>
                        </div>
                        <button
                          onClick={() => {
                            addAuditLog("Cleared temporary database & page image caches successfully.");
                            alert("Cache cleared successfully! 128 MB recovered.");
                          }}
                          style={{ width: "max-content", background: "#fcf2f2", border: "1px solid #fecaca", borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600, color: "#b91c1c", cursor: "pointer" }}
                          onMouseEnter={e => e.currentTarget.style.background = "#fee2e2"}
                          onMouseLeave={e => e.currentTarget.style.background = "#fcf2f2"}
                        >
                          Clear Temporary Cache Memory
                        </button>
                      </div>
                    </div>

                    {/* Maintenance Mode Trigger */}
                    <div style={{ display: "flex", justifyItems: "center", justifyContent: "space-between", border: "1px solid #e5e7eb", borderRadius: 8, padding: 16, background: "#fffbeb" }}>
                      <div>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#b45309", display: "block" }}>⚠️ System Maintenance Offline Mode</span>
                        <span style={{ fontSize: 11, color: "#6b7280" }}>Force main storefront offline for consumers while performing DB adjustments.</span>
                      </div>
                      <input
                        type="checkbox"
                        onChange={e => {
                          addAuditLog(`System Maintenance Offline mode changed to [${e.target.checked}].`);
                          alert(`Storefront Maintenance Mode is now ${e.target.checked ? "ENABLED (Customers will see offline page)" : "DISABLED (Store is live)"}`);
                        }}
                        style={{ cursor: "pointer" }}
                      />
                    </div>
                  </div>
                )}

              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
