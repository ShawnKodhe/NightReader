import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";

const DefaultFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-[#12100c]">
    <div className="w-8 h-8 border-4 border-amber-200/20 border-t-amber-200/80 rounded-full animate-spin"></div>
  </div>
);

export default function ProtectedRoute({ fallback = <DefaultFallback />, unauthenticatedElement }) {
  const { isAuthenticated, isLoadingAuth } = useAuth();

  if (isLoadingAuth) return fallback;
  if (!isAuthenticated) return unauthenticatedElement;
  return <Outlet />;
}
