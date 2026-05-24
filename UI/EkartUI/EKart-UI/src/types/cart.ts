// src/types/cart.ts
// TypeScript type definitions for Cart domain

/** Raw API response shape from GET /api/Cart */
export interface CartItemDto {
  productId:   number;
  productName: string;
  quantity:    number;
  price:       number;
  imageUrl:    string;
}

export interface CartApiResponse {
  cartId:    number;
  cartItems: CartItemDto[];
}

/** Frontend-normalized cart item */
export interface CartItem {
  productId:   number;
  productName: string;
  quantity:    number;
  price:       number;
  imageUrl:    string;
}

export interface AddToCartDto {
  productId: number;
  quantity:  number;
}

export interface UpdateCartDto {
  productId: number;
  quantity:  number;
}

/** @deprecated — legacy type kept for existing references, use CartItemDto */
export interface RawCartItemDto extends CartItemDto {}
