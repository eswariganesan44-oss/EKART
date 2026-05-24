import api from "./api";
import type { OrderDto, PlaceOrderDto } from "../types/order";

// ── Customer ────────────────────────────────────────────────────────────────

export const placeOrder = async (data: PlaceOrderDto): Promise<OrderDto> => {
  const response = await api.post<OrderDto>("/Order", data);
  return response.data;
};

export const getOrders = async (): Promise<OrderDto[]> => {
  const response = await api.get<OrderDto[]>("/Order");
  return response.data;
};

// ── Admin ───────────────────────────────────────────────────────────────────

export const getAllOrders = async (): Promise<OrderDto[]> => {
  const response = await api.get<OrderDto[]>("/Order/admin");
  return response.data;
};

export const updateOrderStatus = async (orderId: number, status: string): Promise<void> => {
  await api.put(`/Order/admin/${orderId}/status`, { status });
};