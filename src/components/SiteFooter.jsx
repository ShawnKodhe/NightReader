import React from "react";
import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
    <footer className="mt-20 pt-8 border-t border-amber-100/10 text-center">
      <nav className="flex items-center justify-center gap-6 text-xs font-heading tracking-wide text-amber-100/40">
        <Link to="/about" className="hover:text-amber-100/80 transition-colors">About</Link>
        <Link to="/contact" className="hover:text-amber-100/80 transition-colors">Contact</Link>
      </nav>
      <p className="mt-3 text-[11px] text-amber-100/25">© {new Date().getFullYear()} NightReader</p>
    </footer>
  );
}