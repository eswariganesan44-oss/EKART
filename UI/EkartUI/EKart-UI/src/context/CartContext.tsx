import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { getCart, addToCart as addToCartApi, removeFromCart as removeFromCartApi, updateCart as updateCartApi } from '../services/cartService';
import { useAuth } from './AuthContext';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CartItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
  imageUrl: string;
}

interface CartContextType {
  cartItems: CartItem[];
  cartCount: number;
  cartTotal: number;
  isLoading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
  updateQuantity: (productId: number, newQuantity: number) => Promise<void>;
  clearCart: () => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  // Derived state — computed, not stored
  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCartItems([]);
      return;
    }
    setIsLoading(true);
    try {
      const data = await getCart();

      // FIX: Backend now uses ReferenceHandler.IgnoreCycles — response is
      // clean JSON with no $values/$id artifacts. Simple array mapping:
      const rawItems: Array<{
        productId: number;
        productName?: string;
        quantity: number;
        price: number;
        imageUrl?: string;
      }> = data?.cartItems ?? [];

      const mappedItems: CartItem[] = rawItems.map(item => ({
        productId:   item.productId,
        productName: item.productName ?? 'Product',
        quantity:    item.quantity,
        price:       item.price,
        imageUrl:    item.imageUrl ?? '',
      }));

      setCartItems(mappedItems);
    } catch (error) {
      console.error('Failed to fetch cart:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Refresh cart whenever the logged-in user changes
  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (productId: number, quantity = 1) => {
    await addToCartApi(productId, quantity);
    await refreshCart();
  };

  const removeFromCart = async (productId: number) => {
    await removeFromCartApi(productId);
    await refreshCart();
  };

  const updateQuantity = async (productId: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      await removeFromCart(productId);
      return;
    }
    await updateCartApi({ productId, quantity: newQuantity });
    await refreshCart();
  };

  const clearCart = () => setCartItems([]);

  return (
    <CartContext.Provider value={{
      cartItems,
      cartCount,
      cartTotal,
      isLoading,
      refreshCart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }}>
      {children}
    </CartContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
