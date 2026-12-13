import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

const baseUrl = import.meta.env.VITE_APP_URL;

const ProtectedRoute = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const checkAuth = async () => {
      try {
        const res = await fetch(`${baseUrl}/admin-user`, {
          method: "GET",
          credentials: "include",
        });

        // ❌ ANY non-200 → unauthorized
        if (!res.ok) {
          if (active) setAuthorized(false);
          return;
        }

        const data = await res.json();

        if (active && data?.success === true) {
          setAuthorized(true);
        } else {
          setAuthorized(false);
        }
      } catch {
        // ❌ Network / JS error → unauthorized
        if (active) setAuthorized(false);
      } finally {
        if (active) setLoading(false);
      }
    };

    checkAuth();

    return () => {
      active = false;
    };
  }, []);

  // 🔒 While checking, show NOTHING (no hints)
  if (loading) return null;

  // 🔥 Unauthorized → HOME (not admin login)
  return authorized ? children : <Navigate to="/" replace />;
};

export default ProtectedRoute;
