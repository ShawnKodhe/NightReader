import { useEffect } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useLocation } from "react-router-dom";

export default function RedirectToLogin() {
  const { navigateToLogin } = useAuth();
  const location = useLocation();

  useEffect(() => {
    navigateToLogin(`${location.pathname}${location.search}`);
  }, [navigateToLogin, location.pathname, location.search]);

  return null;
}
