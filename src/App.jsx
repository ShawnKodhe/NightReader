import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from "@tanstack/react-query"
import { queryClientInstance } from "@/lib/query-client"
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import PageNotFound from "./lib/PageNotFound";
import { AuthProvider, useAuth } from "@/lib/AuthContext";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedRoute from "@/components/ProtectedRoute";
import RedirectToLogin from "@/components/RedirectToLogin";
import EntryRoute from "./components/EntryRoute";
import Library from "./pages/Library";
import Reader from "./pages/Reader";
import Discover from "./pages/Discover";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import About from "./pages/About";
import Contact from "./pages/Contact";

const AuthenticatedApp = () => {
  const { isLoadingAuth, authError } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#12100c]">
        <div className="w-8 h-8 border-4 border-amber-200/20 border-t-amber-200/80 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError?.type === "config_missing") {
    return (
      <div className="min-h-screen bg-[#12100c] text-amber-50 flex items-center justify-center px-6">
        <div className="max-w-lg w-full bg-[#1c1610] border border-[#3a2f22] rounded-sm p-8">
          <p className="text-xs tracking-[0.3em] uppercase text-amber-200/50 mb-3">Setup required</p>
          <h1 className="font-heading text-3xl mb-3">Connect Supabase</h1>
          <p className="text-amber-100/70 text-sm leading-relaxed mb-4">{authError.message}</p>
          <div className="bg-[#12100c] border border-[#3a2f22] rounded-sm p-4 text-sm text-amber-100/80 font-mono space-y-1">
            <div>VITE_SUPABASE_URL=...</div>
            <div>VITE_SUPABASE_ANON_KEY=...</div>
          </div>
          <p className="text-amber-100/50 text-xs mt-4">See <code>README.md</code> for the schema and setup steps.</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<EntryRoute />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<RedirectToLogin />} />}>
        <Route path="/library" element={<Library />} />
        <Route path="/book/:id" element={<Reader />} />
        <Route path="/discover" element={<Discover />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App
