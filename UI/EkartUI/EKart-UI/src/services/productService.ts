import api from "./api";
import type { Product, PaginatedResult } from "../types/product";

export const getProducts = async (params?: any): Promise<PaginatedResult<Product>> => {
  const response = await api.get("/Product", { params });
  return response.data;
};

export const fetchProductById = async (id: number): Promise<Product> => {
  const response = await api.get(`/Product/${id}`);
  return response.data;
};

export const createProduct = async (data: any) => {
  const response = await api.post("/Product", data);
  return response.data;
};

export const updateProduct = async (id: number, data: any) => {
  const response = await api.put(`/Product/${id}`, data);
  return response.data;
};

export const deleteProduct = async (id: number) => {
  const response = await api.delete(`/Product/${id}`);
  return response.data;
};