import React, { createContext, useContext, useState, useEffect } from "react";
import { getWishlist, addToWishlist as addToWishlistApi, removeFromWishlist as removeFromWishlistApi } from "../services/wishlistService";
import { useAuth } from "./AuthContext";
import type { Product } from "../types/product";


interface WishlistContextType {
  wishlistItems: Product[];
  loading: boolean;
  addToWishlist: (product: Product) => Promise<void>;
  removeFromWishlist: (productId: number) => Promise<void>;
  isInWishlist: (productId: number) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const refreshWishlist = async () => {
    if (!user) {
      setWishlistItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await getWishlist();
     const items = data.items || [];

      const mappedItems = items.map((item: import('../types/product').RawWishlistItemDto) => ({
        id: item.productId,
        name: item.productName,
        price: item.price,
        imageUrl: item.imageUrl,
        description: "",
      }));

setWishlistItems(mappedItems);
    } catch (error) {
      console.error("Failed to fetch wishlist", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshWishlist();
  }, [user]);

  const addToWishlist = async (product: Product) => {
    try {
      await addToWishlistApi(product.id);
      await refreshWishlist();
    } catch (error) {
      console.error("Failed to add to wishlist", error);
    }
  };

  const removeFromWishlist = async (productId: number) => {
    try {
      await removeFromWishlistApi(productId);
      await refreshWishlist();
    } catch (error) {
      console.error("Failed to remove from wishlist", error);
    }
  };

  const isInWishlist = (productId: number) => {
    return wishlistItems.some(item => item.id === productId);
  };

  return (
    <WishlistContext.Provider value={{ wishlistItems, loading, addToWishlist, removeFromWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
};
