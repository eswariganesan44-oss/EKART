import api from "./api";

export const getWishlist = async () => {
  const response = await api.get("/Wishlist");
  return response.data;
};

export const addToWishlist = async (productId: number) => {
  const response = await api.post("/Wishlist", { productId });
  return response.data;
};

export const removeFromWishlist = async (productId: number) => {
  const response = await api.delete(`/Wishlist/${productId}`);
  return response.data;
};