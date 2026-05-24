import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProducts } from "../services/productService";
import type { Product } from "../types/product";
import ProductCard from "../components/ProductCard";

const CATEGORIES = [
  { icon: "📱", label: "Electronics", param: "Electronics" },
  { icon: "👕", label: "Fashion",     param: "Fashion" },
  { icon: "🏠", label: "Home Decor",  param: "Home" },
  { icon: "⌚", label: "Accessories", param: "Accessories" },
];

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    getProducts({ pageSize: 4 })
      .then(data => setFeaturedProducts(data.items.slice(0, 4)))
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col">

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight mb-4">
            Quality Products,<br />
            <span className="text-blue-200">Delivered to Your Door.</span>
          </h1>
          <p className="text-blue-100 text-lg mb-8 max-w-md">
            Discover the latest trends in electronics, fashion, and home decor.
          </p>
          <button
            onClick={() => navigate("/products")}
            className="bg-white text-blue-700 font-bold px-8 py-3.5 rounded-lg
                       hover:bg-blue-50 transition-colors text-sm shadow-lg"
          >
            Shop All Products →
          </button>
        </div>
      </section>

      {/* ── Categories ────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto w-full px-4 py-14">
        <h2 className="text-xl font-bold text-slate-800 mb-6">Shop by Category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {CATEGORIES.map(cat => (
            <div
              key={cat.label}
              onClick={() => navigate(`/products?category=${cat.param}`)}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center gap-3
                         cursor-pointer hover:border-blue-300 hover:shadow-md hover:-translate-y-0.5
                         transition-all duration-200 text-center"
            >
              <span className="text-4xl">{cat.icon}</span>
              <h3 className="font-semibold text-slate-700 text-sm">{cat.label}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured Products ─────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto w-full px-4 pb-14">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-800">Featured Products</h2>
          <button
            onClick={() => navigate("/products")}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
          >
            View All →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {featuredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

    </div>
  );
}
