import api from "./api";

export interface Category {
  id: number;
  name: string;
}

export const fetchCategories = async (): Promise<Category[]> => {
  const response = await api.get("/Category");
  return response.data;
};

export const createCategory = async (data: any) => {
  const response = await api.post("/Category", data);
  return response.data;
};

export const deleteCategory = async (id: number) => {
  const response = await api.delete(`/Category/${id}`);
  return response.data;
};

export const updateCategory = async (id: number, data: any) => {
  const response = await api.put(`/Category/${id}`, data);
  return response.data;
};
