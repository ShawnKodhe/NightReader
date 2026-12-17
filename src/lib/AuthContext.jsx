import React, { createContext, useState, useContext, useEffect } from "react";
import { api } from "@/lib/api";
import { supabaseConfigured } from "@/lib/supabaseClient";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!supabaseConfigured) {
        if (mounted) {
          setAuthError({
            type: "config_missing",
            message: "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.",
          });
          setIsLoadingAuth(false);
        }
        return;
      }
      try {
        const currentSession = await api.auth.getSession();
        if (!mounted) return;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
      } catch (error) {
        if (!mounted) return;
        setAuthError({ type: "auth_error", message: error.message || "Failed to load session" });
      } finally {
        if (mounted) setIsLoadingAuth(false);
      }
    };

    init();

    if (!supabaseConfigured) return () => { mounted = false; };

    const { data: sub } = api.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsLoadingAuth(false);
    });

    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe?.();
    };
  }, []);

  const logout = async (shouldRedirect = true) => {
    try {
      await api.auth.signOut();
    } finally {
      setUser(null);
      setSession(null);
      if (shouldRedirect) window.location.href = "/";
    }
  };

  const navigateToLogin = (returnTo) => {
    const next = returnTo || `${window.location.pathname}${window.location.search}`;
    const url = next && next !== "/" ? `/login?returnTo=${encodeURIComponent(next)}` : "/login";
    window.location.href = url;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAuthenticated: !!user,
        isLoadingAuth,
        isLoadingPublicSettings: false,
        authError,
        appPublicSettings: null,
        authChecked: !isLoadingAuth,
        logout,
        navigateToLogin,
        checkAppState: async () => {},
        checkUserAuth: async () => {},
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
