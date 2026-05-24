// src/hooks/useProducts.ts
// Custom hook for fetching and filtering products

import { useState, useEffect } from 'react';
import { getProducts } from '../services/productService';
import type { Product } from '../types';

interface UseProductsOptions {
  categoryId?: number;
  search?: string;
}

interface UseProductsReturn {
  products: Product[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Custom hook to fetch products with optional filtering
 * 
 * @example
 * const { products, loading, error } = useProducts({ categoryId: 1 });
 */
export const useProducts = (options: UseProductsOptions = {}): UseProductsReturn => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getProducts(options);
        setProducts(data.items);
      } catch (err) {
        setError('Failed to load products. Please try again.');
        console.error('useProducts error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [options.categoryId, options.search, refreshKey]);

  const refetch = () => setRefreshKey((prev) => prev + 1);

  return { products, loading, error, refetch };
};
