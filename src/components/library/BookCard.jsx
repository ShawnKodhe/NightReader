import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Image } from "@/components/ui/image";
import CollectionMenu from "@/components/library/CollectionMenu";
import CoverArtButton from "@/components/library/CoverArtButton";

export default function BookCard({ book, index, collections = [], onChanged }) {
  const pct = book.reading_pct || 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: index * 0.08, ease: "easeOut" }}
    >
      <Link to={`/book/${book.id}`} className="group block">
        <div className="relative mx-auto w-full max-w-[260px]">
          <CollectionMenu book={book} collections={collections} onChanged={onChanged} />
          <CoverArtButton book={book} onChanged={onChanged} />
          <div className="absolute -inset-6 rounded-full bg-amber-200/10 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-700" />
          <div className="relative rounded-sm p-3 bg-gradient-to-b from-[#3a2f22] via-[#2a2118] to-[#1c1610] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)]">
            <div className="relative aspect-[3/4] overflow-hidden bg-[#0d0a07]">
              {book.cover_url ? (
                <Image src={book.cover_url} alt={book.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-heading text-amber-100/40 text-lg italic p-4 text-center">
                  {book.title}
                </div>
              )}
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-br from-white/25 via-white/5 to-transparent" />
              <div className="absolute -left-1/3 top-0 h-full w-1/3 rotate-12 bg-white/10 blur-sm transition-transform duration-700 group-hover:translate-x-[350%]" />
              <div className="absolute inset-0 ring-1 ring-inset ring-white/15 pointer-events-none" />
            </div>
          </div>
          <div className="mt-4 mx-auto w-fit max-w-full px-4 py-2 rounded-sm bg-gradient-to-b from-[#8a6d3b] to-[#6b5330] shadow-md text-center">
            <p className="font-heading text-sm tracking-wide text-amber-50 truncate">{book.title}</p>
            {book.author && <p className="text-[11px] italic text-amber-100/70 truncate">{book.author}</p>}
            {pct > 0 && (
              <div className="mt-1.5">
                <div className="h-1 rounded-full bg-black/30 overflow-hidden">
                  <div className="h-full rounded-full bg-amber-300/90" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[10px] text-amber-100/60 mt-0.5">{pct}% read</p>
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
