// src/hooks/useOrders.ts
// Custom hook for fetching the current user's order history.

import { useState, useEffect } from 'react';
import { getOrders } from '../services/orderService';
import type { OrderDto } from '../types/order'; // BUG-11 FIX: direct import, not barrel

interface UseOrdersReturn {
  orders: OrderDto[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Custom hook to fetch the current user's order history.
 * @example
 * const { orders, loading, error, refetch } = useOrders();
 */
export const useOrders = (): UseOrdersReturn => {
  const [orders, setOrders]   = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getOrders();
        // BUG-03 FIX: Backend now returns clean arrays (ReferenceHandler.IgnoreCycles).
        // Removed legacy `data.$values` fallback — was dead code and masked type errors.
        setOrders(Array.isArray(data) ? data : []);
      } catch (err: unknown) {
        // BUG-03 FIX: typed as unknown instead of implicit any
        const msg = err instanceof Error ? err.message : 'Failed to load orders. Please try again.';
        setError(msg);
        console.error('useOrders error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [refreshKey]);

  const refetch = () => setRefreshKey((prev) => prev + 1);

  return { orders, loading, error, refetch };
};
