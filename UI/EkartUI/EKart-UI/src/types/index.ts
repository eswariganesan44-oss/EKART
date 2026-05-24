// src/types/index.ts
// Central barrel export for all TypeScript types
// ✅ Import types from here: import type { User, Product } from '../types'

export type { User, LoginDto, RegisterDto, AuthResponse } from './auth';
export type { Product } from './product';
export type { CartItem, CartItemDto, AddToCartDto, UpdateCartDto } from './cart';
export type { OrderDto, OrderItemDto, PlaceOrderDto } from './order';
