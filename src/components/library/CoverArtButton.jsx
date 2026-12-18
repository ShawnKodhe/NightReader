import React, { useState } from "react";
import { api } from "@/lib/api";
import { generateCover } from "@/lib/coverArt";
import { Palette, Loader2 } from "lucide-react";

const STATUS_LABELS = {
  queued: "Queued in ElevenLabs...",
  pending: "Queued in ElevenLabs...",
  generating: "Painting your cover...",
  ready: "Saving cover...",
};

export default function CoverArtButton({ book, onChanged }) {
  const [painting, setPainting] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const paint = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPainting(true);
    setError("");
    setStatus("Starting ElevenLabs...");

    try {
      const url = await generateCover(book, {
        fallback: true,
        onStatus: (step) => setStatus(STATUS_LABELS[step] || "Painting your cover..."),
        onError: (err) => setError(err.message || "Could not paint this cover."),
      });
      if (url) await api.books.update(book.id, { cover_url: url });
      onChanged?.();
    } catch (err) {
      setError(err.message || "Could not save this cover.");
    } finally {
      setPainting(false);
      setStatus("");
    }
  };

  return (
    <>
      <button
        onClick={paint}
        disabled={painting}
        title={book.cover_url ? "Paint a new cover with ElevenLabs" : "Paint a cover with ElevenLabs"}
        className="absolute top-5 right-14 z-10 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-amber-100/70 hover:text-amber-100 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 disabled:opacity-100 transition-opacity"
      >
        {painting ? <Loader2 className="w-4 h-4 animate-spin text-amber-300" /> : <Palette className="w-4 h-4" />}
      </button>
      {(painting || error) && (
        <div
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className={`absolute right-0 top-10 z-20 w-56 rounded-sm border px-2 py-1.5 text-[10px] leading-snug shadow-lg ${
            error
              ? "border-red-400/30 bg-[#241c12] text-red-200/90"
              : "border-amber-100/15 bg-[#18130d] text-amber-100/70"
          }`}
        >
          {error || status}
        </div>
      )}
    </>
  );
}
