import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  adminOnly?: boolean;
  customerOnly?: boolean;
  requireAuth?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  adminOnly = false,
  customerOnly = false,
  requireAuth = true,
}) => {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  if (adminOnly) {
    if (!user) {
      // Redirect to login if not authenticated
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
    if (!isAdmin) {
      // Redirect to home if admin role is required but user is not an admin
      return <Navigate to="/" replace />;
    }
    return <>{children}</>;
  }

  if (customerOnly) {
    if (user && isAdmin) {
      // Admins are not allowed on customer-only routes; redirect to admin dashboard
      return <Navigate to="/admin" replace />;
    }
    if (requireAuth && !user) {
      // If authentication is required for this customer page, redirect to login
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
    return <>{children}</>;
  }

  if (requireAuth && !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
