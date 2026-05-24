// src/context/index.ts
// Central barrel export for all Context hooks
// ✅ Import from here instead of individual context files

export { useAuth } from './AuthContext';
export { useCart } from './CartContext';
export { useWishlist } from './WishlistContext';

export type { CartItem } from './CartContext';
