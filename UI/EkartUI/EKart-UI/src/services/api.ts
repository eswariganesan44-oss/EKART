import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://localhost:7183/api',
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor: Inject JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Handle 401 Unauthorized (Token expired or invalid)
      if (error.response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        // Optional: window.location.href = "/login";
      }
      
      console.error("Full API Error:", error.response.data);

const validationErrors = error.response.data?.errors;

if (validationErrors) { 
  console.error(validationErrors);
} else {
  console.error(error.response.data?.message || "Something went wrong");
}
    } else {
      console.error("Network Error: Please check your connection");
    }
    return Promise.reject(error);
  }
);

export default api;
