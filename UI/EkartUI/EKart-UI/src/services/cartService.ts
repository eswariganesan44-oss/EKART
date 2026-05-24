import api from "./api";
import type { CartApiResponse, AddToCartDto } from "../types/cart";

export const getCart = async (): Promise<CartApiResponse> => {
  const response = await api.get<CartApiResponse>("/cart");
  return response.data;
};

export const addToCart = async (productId: number, quantity = 1): Promise<void> => {
  await api.post("/cart/add", { productId, quantity } satisfies AddToCartDto);
};

export const updateCart = async (data: AddToCartDto): Promise<void> => {
  await api.put("/cart", data);
};

export const removeFromCart = async (productId: number): Promise<void> => {
  await api.delete(`/cart/${productId}`);
};