import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";

export default function About() {
  return (
    <div className="min-h-screen bg-[#12100c] bg-[radial-gradient(ellipse_at_top,rgba(120,90,40,0.15),transparent_60%)]">
      <div className="max-w-3xl mx-auto px-6 py-14">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-amber-100/50 hover:text-amber-100 transition-colors mb-10">
          <ArrowLeft className="w-4 h-4" /> Back home
        </Link>

        <article>
          <h1 className="font-heading text-4xl md:text-5xl text-amber-50 mb-6">About NightReader</h1>
          <div className="mx-auto mb-8 w-24 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
          <div className="space-y-5 text-amber-100/70 font-body leading-relaxed text-[15px]">
            <p>
              NightReader is a refined digital library that transforms the way you collect and read books.
              Upload your own PDFs or import thousands of free public-domain classics from Project Gutenberg,
              and each one is presented as an art piece in a candlelit gallery — complete with AI-generated
              cover art, curated collections, and a spotlight aesthetic that makes every shelf feel like a
              private museum.
            </p>
            <p>
              The reading room is built for long, comfortable sessions. Choose between a warm paper theme and
              a neon circuit theme, adjust the type to your liking, look up any word with a tap, search inside
              the book, follow a structured table of contents, and set ambient background audio to match your
              mood. Your progress, bookmarks, and reading time travel with your account across every device.
            </p>
            <p>
              NightReader is built for curious readers, students, and anyone who wants their library to feel as
              considered as the books themselves. It is crafted by an independent team passionate about
              beautiful, distraction-free reading.
            </p>
          </div>
        </article>

        <SiteFooter />
      </div>
    </div>
  );
}