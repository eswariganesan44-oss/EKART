import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { User, LoginDto, RegisterDto } from "../types/auth";
import { loginUser, registerUser, getCurrentUser } from "../services/authService";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (data: LoginDto) => Promise<User>;
  register: (data: RegisterDto) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize auth state on mount — re-hydrate from stored token
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const userData = await getCurrentUser();
          setUser(userData);
        } catch {
          // Token expired or invalid — clear it silently
          localStorage.removeItem("token");
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (data: LoginDto) => {
    const response = await loginUser(data);
    localStorage.setItem("token", response.token);
    const userData = await getCurrentUser();
    setUser(userData);
    return userData;
  };

  const register = async (data: RegisterDto) => {
    await registerUser(data);
    // Don't auto-login after register; let user land on login page
  };

  // FIX: useNavigate() cannot be called inside a context Provider that wraps
  // <BrowserRouter>. Use a custom event so App.tsx or a component can react.
  // This is the correct pattern — the context dispatches, a component navigates.
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    // Fire a custom event — App.tsx/Navbar can listen and call navigate('/login')
    window.dispatchEvent(new CustomEvent("auth:logout"));
  }, []);

  const isAdmin = user?.role === "Admin";

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
