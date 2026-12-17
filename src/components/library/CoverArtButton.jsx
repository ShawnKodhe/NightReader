import React, { useState } from "react";
import { api } from "@/lib/api";
import { generateCover } from "@/lib/coverArt";
import { Palette, Loader2 } from "lucide-react";

export default function CoverArtButton({ book, onChanged }) {
  const [painting, setPainting] = useState(false);

  const paint = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPainting(true);
    try {
      const url = await generateCover(book, { fallback: true });
      if (url) await api.books.update(book.id, { cover_url: url });
      onChanged?.();
    } finally {
      setPainting(false);
    }
  };

  return (
    <button
      onClick={paint}
      disabled={painting}
      title={book.cover_url ? "Paint a new cover" : "Paint a cover"}
      className="absolute top-5 right-14 z-10 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-amber-100/70 hover:text-amber-100 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 disabled:opacity-100 transition-opacity"
    >
      {painting ? <Loader2 className="w-4 h-4 animate-spin text-amber-300" /> : <Palette className="w-4 h-4" />}
    </button>
  );
}
