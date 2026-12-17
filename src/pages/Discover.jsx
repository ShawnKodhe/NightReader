import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Search, Loader2, X } from "lucide-react";
import FreeBookCard from "@/components/discover/FreeBookCard";
import { generateCover } from "@/lib/coverArt";
import { FEATURED, searchGutendex, fetchPopularPool, getCachedPool, cachePool } from "@/lib/discoverCache";
import SiteFooter from "@/components/SiteFooter";

const TOPICS = ["Fiction", "Mystery", "Philosophy", "Poetry", "Adventure", "Science", "History", "Romance", "Horror", "Fantasy"];

function cleanGutenbergText(raw) {
  let text = raw || "";
  text = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const startMatch = text.match(/\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (startMatch) text = text.slice(startMatch.index + startMatch[0].length);
  const endMatch = text.match(/\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i);
  if (endMatch) text = text.slice(0, endMatch.index);
  if (!startMatch) {
    const start2 = text.match(/\*\*\*\s*START OF[^\n]*\*\*\*/i);
    if (start2) text = text.slice(start2.index + start2[0].length);
  }
  if (!endMatch) {
    const end2 = text.match(/\*\*\*\s*END OF[^\n]*\*\*\*/i);
    if (end2) text = text.slice(0, end2.index);
  }
  // Remove common Jina/HTML wrapper noise if any slipped through
  text = text.replace(/^Title:.*\nURL Source:.*\n(?:Markdown Content:)?\n?/im, "");
  return text.trim();
}

async function fetchWithTimeout(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, redirect: "follow" });
  } finally {
    clearTimeout(timer);
  }
}

function looksLikeBookText(body) {
  if (!body || body.length < 400) return false;
  const head = body.slice(0, 500).toLowerCase();
  if (head.includes("<!doctype html") || head.includes("<html") || head.includes("<head") || head.includes("<body")) return false;
  if ((head.startsWith("{") || head.startsWith("[")) && (head.includes("\"error\"") || head.includes("\"statusCode\""))) return false;
  if (head.includes("project gutenberg")) return true;
  const sample = body.slice(0, 3000);
  const letters = (sample.match(/[a-zA-Z]/g) || []).length;
  const spaces = (sample.match(/\s/g) || []).length;
  return letters > 200 && spaces > 40;
}

async function tryFetchText(url) {
  try {
    const res = await fetchWithTimeout(url, 12000);
    if (!res.ok) return null;
    const body = await res.text();
    return looksLikeBookText(body) ? body : null;
  } catch {
    return null;
  }
}

function gutenbergCandidates(gutenbergId, textUrl) {
  const out = [];
  if (gutenbergId) {
    const id = String(gutenbergId);
    // Common plain-text locations (best first)
    out.push(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`);
    out.push(`https://www.gutenberg.org/files/${id}/${id}-0.txt`);
    out.push(`https://www.gutenberg.org/files/${id}/${id}.txt`);
    out.push(`https://www.gutenberg.org/files/${id}/${id}-8.txt`);
    out.push(`https://www.gutenberg.org/cache/epub/${id}/pg${id}-images.txt`);
    // Mirror (sometimes more permissive)
    const digits = id.split("");
    if (digits.length > 1) {
      const dir = digits.slice(0, -1).join("/");
      out.push(`https://gutenberg.pglaf.org/${dir}/${id}/${id}-0.txt`);
      out.push(`https://gutenberg.pglaf.org/${dir}/${id}/${id}.txt`);
    } else {
      out.push(`https://gutenberg.pglaf.org/0/${id}/${id}-0.txt`);
      out.push(`https://gutenberg.pglaf.org/0/${id}/${id}.txt`);
    }
  }
  // Gutendex-provided text URL last among direct candidates (can be odd formats/redirects)
  if (textUrl && /\.txt(\?|$)/i.test(textUrl)) out.push(textUrl);

  const seen = new Set();
  return out
    .map((u) => (u || "").trim().replace(/^http:\/\//i, "https://"))
    .filter((u) => {
      if (!u || seen.has(u)) return false;
      // avoid known-problematic redirect endpoint
      if (/\/ebooks\/\d+\.txt\.utf-8/i.test(u)) return false;
      seen.add(u);
      return true;
    });
}

async function fetchGutenbergText(book) {
  const candidates = gutenbergCandidates(book.gutenbergId, book.textUrl);
  if (candidates.length === 0) throw new Error("No download source available for this book.");

  // 1) Try direct fetch first (works when browser/network allows CORS)
  for (const url of candidates.slice(0, 3)) {
    const body = await tryFetchText(url);
    if (body) return cleanGutenbergText(body);
  }

  // 2) Proxy fallbacks (browser CORS-friendly). Try a small set to limit wait time.
  const primary = candidates.slice(0, 4);
  const proxyBuilders = [
    (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
    (u) => `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(u)}`,
    (u) => `https://r.jina.ai/http://${u.replace(/^https?:\/\//i, "")}`,
  ];

  for (const build of proxyBuilders) {
    for (const url of primary) {
      const body = await tryFetchText(build(url));
      if (body) return cleanGutenbergText(body);
    }
  }

  // 3) allorigins JSON wrapper fallback
  for (const url of primary) {
    try {
      const res = await fetchWithTimeout(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, 12000);
      if (!res.ok) continue;
      const data = await res.json();
      const body = data?.contents;
      if (looksLikeBookText(body)) return cleanGutenbergText(body);
    } catch {
      // continue
    }
  }

  // 4) Try remaining candidates via proxies as a last resort
  const rest = candidates.slice(4);
  for (const build of proxyBuilders) {
    for (const url of rest) {
      const body = await tryFetchText(build(url));
      if (body) return cleanGutenbergText(body);
    }
  }

  throw new Error("Could not download this ebook right now. Please try again in a moment.");
}

function mergeBooks(prev, incoming) {
  const byId = new Map(prev.map((b) => [b.gutenbergId, b]));
  for (const b of incoming) {
    const existing = byId.get(b.gutenbergId);
    if (!existing) byId.set(b.gutenbergId, b);
    else byId.set(b.gutenbergId, { ...existing, ...b, textUrl: existing.textUrl || b.textUrl, coverUrl: existing.coverUrl || b.coverUrl });
  }
  return Array.from(byId.values());
}

export default function Discover() {
  const [pool, setPool] = useState(() => getCachedPool() || FEATURED);
  const [query, setQuery] = useState("");
  const [activeTopic, setActiveTopic] = useState(null);
  const [loadingPool, setLoadingPool] = useState(!getCachedPool());
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [error, setError] = useState("");
  const [statuses, setStatuses] = useState({});
  const reqId = useRef(0);
  const abortRef = useRef(null);

  useEffect(() => {
    if (getCachedPool()) { setLoadingPool(false); return; }
    let live = true;
    const controller = new AbortController();
    fetchPopularPool(2, { signal: controller.signal })
      .then((books) => {
        if (!live || !books.length) return;
        setPool((prev) => mergeBooks(prev, books));
        cachePool(mergeBooks(getCachedPool() || FEATURED, books));
      })
      .catch(() => {})
      .finally(() => { if (live) setLoadingPool(false); });
    return () => { live = false; controller.abort(); };
  }, []);

  const localResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pool.filter((b) => {
      if (activeTopic) {
        const hay = (b.subjects || []).join(" ").toLowerCase();
        if (!hay.includes(activeTopic.toLowerCase())) return false;
      }
      if (q) {
        const hay = `${b.title} ${b.author} ${(b.subjects || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pool, query, activeTopic]);

  useEffect(() => {
    const q = query.trim();
    const topic = activeTopic;
    if (!q && !topic) {
      setSearchResults(null);
      setSearching(false);
      if (abortRef.current) abortRef.current.abort();
      return;
    }

    const id = ++reqId.current;
    setSearching(true);
    const t = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const live = await searchGutendex({ query: q || undefined, topic: topic || undefined, pages: 2, signal: controller.signal });
        if (id !== reqId.current) return;
        setSearchResults(live);
        setPool((prev) => {
          const merged = mergeBooks(prev, live);
          cachePool(merged);
          return merged;
        });
      } catch (e) {
        if (e?.name === "AbortError") return;
        if (id !== reqId.current) return;
        setSearchResults(null);
      } finally {
        if (id === reqId.current) setSearching(false);
      }
    }, 200);

    return () => clearTimeout(t);
  }, [query, activeTopic]);

  const results = searchResults !== null ? searchResults : localResults;

  const handleAdd = async (book) => {
    setError("");
    setStatuses((s) => ({ ...s, [book.gutenbergId]: "adding" }));
    try {
      const content = await fetchGutenbergText(book);
      if (!content || content.length < 200) throw new Error("Could not download this ebook.");

      const textFile = new File([content], `${book.title}.txt`, { type: "text/plain" });
      const { url: textUrl } = await api.storage.uploadBookFile(textFile, `${book.title}.txt`);

      const created = await api.books.create({
        title: book.title,
        author: book.author || "",
        description: (book.subjects || []).slice(0, 3).join(" / "),
        cover_url: book.coverUrl || "",
        text_url: textUrl,
        file_url: book.textUrl || "",
      });

      setStatuses((s) => ({ ...s, [book.gutenbergId]: "painting" }));
      const coverUrl = await generateCover({ title: book.title, author: book.author, subjects: book.subjects }, { fallback: false });
      if (coverUrl) await api.books.update(created.id, { cover_url: coverUrl });
      setStatuses((s) => ({ ...s, [book.gutenbergId]: "added" }));
    } catch (e) {
      setError(e.message || "Could not add this book.");
      setStatuses((s) => ({ ...s, [book.gutenbergId]: "idle" }));
    }
  };

  const hasFilter = query.trim() || activeTopic;
  const clearFilters = () => { setQuery(""); setActiveTopic(null); setSearchResults(null); };

  return (
    <div className="min-h-screen bg-[#12100c] bg-[radial-gradient(ellipse_at_top,rgba(120,90,40,0.15),transparent_60%)]">
      <div className="max-w-6xl mx-auto px-6 py-14">
        <Link to="/library" className="inline-flex items-center gap-2 text-sm text-amber-100/50 hover:text-amber-100 transition-colors mb-10">
          <ArrowLeft className="w-4 h-4" /> Back to gallery
        </Link>

        <header className="text-center mb-10">
          <p className="text-amber-200/50 tracking-[0.35em] uppercase text-xs mb-4">Public Domain Archive</p>
          <h1 className="font-heading text-4xl md:text-5xl text-amber-50 mb-3">Discover Free Books</h1>
          <div className="mx-auto w-24 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent mb-6" />
          <p className="text-amber-100/40 text-sm italic">Thousands of classics, free to read forever.</p>
        </header>

        <div className="relative max-w-xl mx-auto mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-100/30 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or author..."
            className="pl-9 pr-9 bg-[#1c1610] border-[#3a2f22] text-amber-50 placeholder:text-amber-100/30 font-heading rounded-sm"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-100/40 hover:text-amber-100/80 transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-3">
          {TOPICS.map((topic) => (
            <button
              key={topic}
              onClick={() => setActiveTopic((prev) => (prev === topic ? null : topic))}
              className={`px-3.5 py-1.5 text-xs font-heading tracking-wide rounded-full border transition-colors ${
                activeTopic === topic
                  ? "border-amber-300/60 text-amber-100 bg-amber-300/10"
                  : "border-amber-100/15 text-amber-100/60 hover:text-amber-100 hover:border-amber-100/35"
              }`}
            >
              {topic}
            </button>
          ))}
          {hasFilter && (
            <button onClick={clearFilters} className="px-3.5 py-1.5 text-xs font-heading tracking-wide rounded-full border border-amber-100/15 text-amber-100/50 hover:text-amber-100 transition-colors inline-flex items-center gap-1">
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 mb-8 text-amber-200/40 text-xs h-4">
          {loadingPool ? (
            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading catalog...</>
          ) : searching ? (
            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching free books...</>
          ) : hasFilter && searchResults !== null ? (
            <span>{results.length} result{results.length === 1 ? "" : "s"}</span>
          ) : null}
        </div>

        {error && <p className="text-center text-sm text-red-300/70 italic mb-8">{error}</p>}

        {results.length === 0 ? (
          <p className="text-center py-20 font-heading text-xl italic text-amber-100/40">
            {loadingPool ? "Opening the archive..." : searching ? "Searching..." : "No books found. Try a different search."}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
            {results.map((book) => (
              <FreeBookCard
                key={book.gutenbergId}
                book={book}
                status={statuses[book.gutenbergId]}
                onAdd={handleAdd}
              />
            ))}
          </div>
        )}

        <SiteFooter />
      </div>
    </div>
  );
}
