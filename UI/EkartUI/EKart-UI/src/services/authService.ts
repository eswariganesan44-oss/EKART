import api from "./api";
import type { LoginDto, RegisterDto, AuthResponse } from "../types/auth";


export const loginUser = async (data: LoginDto): Promise<AuthResponse> => {
  const response = await api.post("/Auth/login", data);
  return response.data;
};

export const registerUser = async (data: RegisterDto) => {
  const response = await api.post("/Auth/register", data);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get("/Auth/me");
  return response.data;
};