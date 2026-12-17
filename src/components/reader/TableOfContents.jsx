import React from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export default function TableOfContents({ open, onOpenChange, chapters, totalPages, currentPage, onJump, bookTitle }) {
  const jump = (p) => {
    onJump(p);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="bg-[#1c1610] border-r border-[#3a2f22] text-amber-50 w-[85vw] sm:w-96 overflow-y-auto">
        <SheetHeader className="text-left">
          <SheetTitle className="font-heading text-2xl text-amber-100">Contents</SheetTitle>
          <p className="text-xs uppercase tracking-[0.25em] text-amber-200/40">{bookTitle}</p>
        </SheetHeader>

        <div className="mt-6 space-y-1">
          <button
            onClick={() => jump(0)}
            className={`w-full text-left px-3 py-2.5 rounded-sm transition-colors ${currentPage === 0 ? "bg-amber-300/15 text-amber-100" : "text-amber-100/60 hover:bg-amber-100/5 hover:text-amber-100"}`}
          >
            <span className="font-heading">Title Page</span>
          </button>

          {chapters.length === 0 ? (
            <p className="px-3 py-6 text-sm italic text-amber-100/40">
              No chapter titles were found in this book — use the page navigation or search instead.
            </p>
          ) : (
            chapters.map((c, i) => {
              const active = currentPage === c.page;
              return (
                <button
                  key={`${c.page}-${i}`}
                  onClick={() => jump(c.page)}
                  className={`w-full text-left px-3 py-2 rounded-sm transition-colors ${
                    active ? "bg-amber-300/15 text-amber-100" : "text-amber-100/65 hover:bg-amber-100/5 hover:text-amber-100"
                  }`}
                >
                  {c.label && (
                    <span className="block text-[10px] uppercase tracking-[0.3em] text-amber-200/40 mb-0.5">{c.label}</span>
                  )}
                  <span className="flex items-baseline gap-2">
                    <span className="font-heading leading-snug">{c.title}</span>
                    <span className="flex-1 border-b border-dotted border-amber-100/20 translate-y-[-3px]" />
                    <span className="font-heading text-sm tabular-nums text-amber-200/50">{c.page + 1}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>

        <p className="mt-8 pt-4 border-t border-[#3a2f22] text-xs text-amber-200/40">
          {chapters.length} chapter{chapters.length === 1 ? "" : "s"} · {totalPages} pages
        </p>
      </SheetContent>
    </Sheet>
  );
}