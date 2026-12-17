import { useLocation } from "react-router-dom";

export default function PageNotFound() {
  const location = useLocation();
  const pageName = location.pathname.substring(1);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#12100c] text-amber-50">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-7xl font-light text-amber-200/30">404</h1>
          <div className="h-0.5 w-16 bg-amber-200/20 mx-auto"></div>
        </div>
        <div className="space-y-3">
          <h2 className="text-2xl font-medium text-amber-50 font-heading">Page Not Found</h2>
          <p className="text-amber-100/60 leading-relaxed">
            The page <span className="font-medium text-amber-100/80">"{pageName}"</span> could not be found.
          </p>
        </div>
        <div className="pt-6">
          <button
            onClick={() => (window.location.href = "/")}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-amber-50 bg-[#2a2118] border border-[#3a2f22] rounded-sm hover:bg-[#3a2f22] transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}
