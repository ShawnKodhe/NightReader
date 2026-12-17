import React, { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const MAX_RESULTS = 40;

function snippet(text, index, term) {
  const start = Math.max(0, index - 60);
  const end = Math.min(text.length, index + term.length + 80);
  return {
    before: (start > 0 ? "…" : "") + text.slice(start, index),
    match: text.slice(index, index + term.length),
    after: text.slice(index + term.length, end) + (end < text.length ? "…" : ""),
  };
}

export default function BookSearch({ open, onOpenChange, pages, onJump }) {
  const [query, setQuery] = useState("");

  const pageText = useMemo(
    () => pages.map((blocks) => blocks.map((b) => b.text).join("  ")),
    [pages]
  );

  const results = useMemo(() => {
    const term = query.trim();
    if (term.length < 2) return [];
    const lower = term.toLowerCase();
    const out = [];
    for (let p = 0; p < pageText.length && out.length < MAX_RESULTS; p++) {
      const text = pageText[p];
      const hay = text.toLowerCase();
      let from = 0;
      while (out.length < MAX_RESULTS) {
        const idx = hay.indexOf(lower, from);
        if (idx === -1) break;
        out.push({ page: p, ...snippet(text, idx, term) });
        from = idx + lower.length;
        break; // one hit per page keeps the list readable
      }
    }
    return out;
  }, [query, pageText]);

  const jump = (p) => {
    onJump(p);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1c1610] border-[#3a2f22] text-amber-50 max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-amber-100">Search this book</DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-amber-200/40" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="A word, name or phrase..."
            className="pl-9 bg-[#12100c] border-[#3a2f22] text-amber-50 placeholder:text-amber-100/30"
          />
        </div>

        <div className="max-h-[50vh] overflow-y-auto -mx-2 px-2">
          {query.trim().length < 2 ? (
            <p className="py-6 text-center text-sm italic text-amber-100/40">Type at least two letters.</p>
          ) : results.length === 0 ? (
            <p className="py-6 text-center text-sm italic text-amber-100/40">Nothing found in this book.</p>
          ) : (
            <div className="space-y-1">
              {results.map((r, i) => (
                <button
                  key={i}
                  onClick={() => jump(r.page)}
                  className="w-full text-left px-3 py-2.5 rounded-sm text-sm text-amber-100/70 hover:bg-amber-100/5 hover:text-amber-100 transition-colors"
                >
                  <span className="block text-[11px] uppercase tracking-widest text-amber-200/40 mb-1">
                    Page {r.page + 1}
                  </span>
                  <span className="leading-relaxed">
                    {r.before}
                    <mark className="bg-amber-300/30 text-amber-50 rounded px-0.5">{r.match}</mark>
                    {r.after}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}