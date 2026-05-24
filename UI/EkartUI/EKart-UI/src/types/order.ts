// src/types/order.ts
// Canonical TypeScript type definitions for the Order domain.
// All order-related types live here — do NOT re-declare in page components.

export interface OrderItemDto {
  productId:   number;
  productName: string;
  quantity:    number;
  price:       number;
}

/** Matches OrderResponseDto from the backend */
export interface OrderDto {
  id:            number;
  userId:        number;
  totalAmount:   number;
  status:        string;        // "Confirmed" | "Shipped" | "Delivered" | "Cancelled"
  createdAt:     string;        // ISO 8601
  paymentMethod: string;
  address:       string;
  orderItems:    OrderItemDto[];
}

/** Sent to POST /api/Order */
export interface PlaceOrderDto {
  address:       string;   // FIX #3: backend expects "address" not "shippingAddress"
  paymentMethod: string;
}

/** Status badge colour mapping — must match backend OrderService.UpdateOrderStatusAsync validStatuses */
export const ORDER_STATUS_COLORS: Record<string, string> = {
  Confirmed:  "#2563eb",  // blue
  Processing: "#7c3aed",  // purple  ← was missing
  Shipped:    "#d97706",  // amber
  Delivered:  "#16a34a",  // green
  Cancelled:  "#dc2626",  // red
};
