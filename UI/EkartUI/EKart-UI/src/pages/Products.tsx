import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { getProducts } from "../services/productService";
import { fetchCategories } from "../services/categoryService";
import type { Category } from "../services/categoryService";
import type { Product } from "../types/product";
import ProductCard from "../components/ProductCard";

const PAGE_SIZE = 12;

export default function Products() {
  const [products, setProducts]     = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategoryId = Number(searchParams.get("categoryId")) || 0;
  const pageNumber       = Number(searchParams.get("page")) || 1;
  const searchTerm       = searchParams.get("search") || "";

  useEffect(() => {
    fetchCategories()
      .then(data => setCategories([{ id: 0, name: "All" }, ...data]))
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProducts({
        categoryId: activeCategoryId || undefined,
        search:     searchTerm || undefined,
        pageNumber,
        pageSize:   PAGE_SIZE,
      });
      setProducts(data.items);
      setTotalItems(data.totalItems);
    } catch {
      setError("Failed to load products. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }, [activeCategoryId, pageNumber, searchTerm]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const setCategory = (cat: Category) => {
    setSearchParams({ ...(cat.id !== 0 && { categoryId: String(cat.id) }), page: "1" });
  };

  const setPage = (p: number) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set("page", String(p));
      return next;
    });
  };

  const activeCategoryName = categories.find(c => c.id === activeCategoryId)?.name ?? "All";
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-[220px_1fr] gap-8 items-start">

        {/* ── Sidebar ─────────────────────────────────────────────────── */}
        <aside className="bg-white border border-slate-200 rounded-lg p-5 sticky top-20">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4 pb-3 border-b border-slate-200">
            Categories
          </h3>
          <ul className="space-y-0.5">
            {categories.map(cat => (
              <li
                key={cat.id}
                onClick={() => setCategory(cat)}
                className={`px-3 py-2 rounded-md text-sm cursor-pointer transition-all duration-150
                  ${activeCategoryId === cat.id
                    ? 'bg-blue-50 text-blue-600 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                  }`}
              >
                {cat.name}
              </li>
            ))}
          </ul>
        </aside>

        {/* ── Main ────────────────────────────────────────────────────── */}
        <main className="flex flex-col gap-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-bold text-slate-800">{activeCategoryName} Products</h2>
            <p className="text-sm text-slate-500">
              {loading ? "Loading…" : `${totalItems} items found`}
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 border-l-4 border-l-red-500 rounded-lg text-red-700 text-sm font-medium">
              ⚠️ {error}
            </div>
          )}

          {/* Skeleton or Grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                <div
                  key={i}
                  className="bg-slate-200 rounded-lg h-64 skeleton-pulse"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 text-slate-500">
              <span className="text-5xl block mb-4">🔍</span>
              <h3 className="text-lg font-bold text-slate-700 mb-2">No products found</h3>
              <p className="text-sm">Try selecting a different category or clearing your search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && !loading && (
            <div className="flex items-center justify-center gap-4 py-4">
              <button
                onClick={() => setPage(pageNumber - 1)}
                disabled={pageNumber <= 1}
                className="px-4 py-2 text-sm font-medium bg-white border border-slate-200 rounded-md
                           hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Previous
              </button>
              <span className="text-sm text-slate-500 font-medium min-w-[100px] text-center">
                Page {pageNumber} of {totalPages}
              </span>
              <button
                onClick={() => setPage(pageNumber + 1)}
                disabled={pageNumber >= totalPages}
                className="px-4 py-2 text-sm font-medium bg-white border border-slate-200 rounded-md
                           hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}