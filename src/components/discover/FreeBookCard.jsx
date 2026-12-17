import React from "react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { Check, Download, Loader2, BookOpen } from "lucide-react";

export default function FreeBookCard({ book, status, onAdd }) {
  const unavailable = !book.textUrl && !book.gutenbergId;

  return (
    <div className="group">
      <div className="relative aspect-[2/3] overflow-hidden rounded-sm bg-[#1c1610] border border-amber-100/10 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)]">
        {book.coverUrl ? (
          <Image src={book.coverUrl} alt={book.title} className="w-full h-full" fittingType="fill" />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-4 text-center">
            <BookOpen className="w-8 h-8 text-amber-200/30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        {unavailable && (
          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-sm bg-black/75 text-[10px] tracking-wide text-amber-100/80 font-heading">
            Unavailable
          </div>
        )}
      </div>

      <div className="mt-3">
        <p className="font-heading text-amber-50 leading-snug line-clamp-2">{book.title}</p>
        {book.author && <p className="text-xs italic text-amber-100/40 mt-0.5 line-clamp-1">{book.author}</p>}
        <Button
          size="sm"
          disabled={unavailable || status === "adding" || status === "painting" || status === "added"}
          onClick={() => onAdd(book)}
          className="mt-2.5 w-full bg-gradient-to-b from-[#8a6d3b] to-[#6b5330] hover:from-[#9a7d4b] hover:to-[#7b6340] text-amber-50 font-heading tracking-wide rounded-sm disabled:opacity-70"
        >
          {unavailable ? (
            <><BookOpen className="w-3.5 h-3.5 mr-1.5" /> Unavailable</>
          ) : status === "adding" ? (
            <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Adding...</>
          ) : status === "painting" ? (
            <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Painting cover...</>
          ) : status === "added" ? (
            <><Check className="w-3.5 h-3.5 mr-1.5" /> In your library</>
          ) : (
            <><Download className="w-3.5 h-3.5 mr-1.5" /> Add to Library</>
          )}
        </Button>
      </div>
    </div>
  );
}
