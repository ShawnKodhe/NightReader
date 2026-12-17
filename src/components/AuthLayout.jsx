import React from "react";

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="auth-theme min-h-screen flex items-center justify-center bg-[#12100c] bg-[radial-gradient(ellipse_at_top,rgba(120,90,40,0.15),transparent_60%)] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-b from-[#8a6d3b] to-[#6b5330] shadow-lg mb-5">
            <Icon className="w-6 h-6 text-amber-50" aria-hidden="true" />
          </div>
          <p className="text-amber-200/50 tracking-[0.35em] uppercase text-xs mb-3">The Reading Gallery</p>
          <h1 className="font-heading text-4xl text-amber-50">{title}</h1>
          {subtitle && <p className="text-amber-100/50 mt-2 text-sm italic">{subtitle}</p>}
          <div className="mx-auto mt-5 w-24 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
        </div>
        <div className="bg-[#1c1610] rounded-sm shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] border border-[#3a2f22] p-8">
          {children}
        </div>
        {footer && (
          <p className="text-center text-sm text-amber-100/50 mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}