import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import {
  ArrowLeft, Minus, Plus, Bookmark, ChevronLeft, ChevronRight, List, Search, CloudOff,
  StickyNote, SlidersHorizontal, Trash2, Save, X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { parseBook } from "@/pages/reader/parseBook";
import TableOfContents from "@/components/reader/TableOfContents";
import BookSearch from "@/components/reader/BookSearch";
import WordLookup from "@/components/reader/WordLookup";
import AmbientAudio from "@/components/reader/AmbientAudio";
import ReadAloud from "@/components/reader/ReadAloud";
import { THEMES, COLOR_FILTERS } from "@/pages/reader/themes";
import { cacheBook, getCachedBook } from "@/lib/offlineCache";
import {
  applyNarratorPersonality,
  buildNarrationText,
  fetchElevenLabsCredits,
  fetchElevenLabsVoices,
  getElevenLabsApiKey,
  getElevenLabsVoiceId,
  getPageText,
  pickPreferredVoice,
  setElevenLabsApiKey,
  setElevenLabsVoiceId,
} from "@/lib/elevenLabs";
import { findCachedVoiceIds } from "@/lib/narrationCache";

const FONT_OPTIONS = [
  { id: "serif", label: "Serif", className: "font-heading" },
  { id: "sans", label: "Sans", className: "font-body" },
  { id: "mono", label: "Mono", className: "font-mono" },
];

const WIDTH_OPTIONS = [
  { id: "narrow", label: "Narrow", className: "max-w-2xl" },
  { id: "normal", label: "Normal", className: "max-w-3xl" },
  { id: "wide", label: "Wide", className: "max-w-4xl" },
];

const formatCount = (value) =>
  new Intl.NumberFormat().format(Math.max(0, Math.round(Number(value) || 0)));

function formatCreditReset(unix) {
  const stamp = Number(unix);
  if (!stamp || stamp < 0) return "";
  const date = new Date(stamp * 1000);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function loadReaderPrefs() {
  try {
    return JSON.parse(localStorage.getItem("reader_prefs") || "{}");
  } catch {
    return {};
  }
}

export default function Reader() {
  const { id } = useParams();
  const prefs = useMemo(loadReaderPrefs, []);
  const [book, setBook] = useState(null);
  const [text, setText] = useState(null);
  const [fontSize, setFontSize] = useState(prefs.fontSize || 20);
  const [page, setPage] = useState(0);
  const [bookmarkedPage, setBookmarkedPage] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem("reader_theme") || prefs.theme || "paper");
  const [colorFilter, setColorFilter] = useState(prefs.colorFilter || "none");
  const [fontFamily, setFontFamily] = useState(prefs.fontFamily || "serif");
  const [lineHeight, setLineHeight] = useState(prefs.lineHeight || 1.9);
  const [pageWidth, setPageWidth] = useState(prefs.pageWidth || "normal");
  const [tocOpen, setTocOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [savingNote, setSavingNote] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [offline, setOffline] = useState(false);
  const [elevenKey, setElevenKey] = useState(() => getElevenLabsApiKey());
  const [elevenVoice, setElevenVoice] = useState(() => getElevenLabsVoiceId());
  const [elevenVoices, setElevenVoices] = useState([]);
  const [elevenLoadingVoices, setElevenLoadingVoices] = useState(false);
  const [elevenVoiceError, setElevenVoiceError] = useState("");
  const [elevenCredits, setElevenCredits] = useState(null);
  const [elevenCreditsError, setElevenCreditsError] = useState("");
  const [cachedVoiceIds, setCachedVoiceIds] = useState([]);

  const t = THEMES[theme] || THEMES.paper;
  const filter = COLOR_FILTERS[colorFilter] || COLOR_FILTERS.none;
  const fontClass = (FONT_OPTIONS.find((f) => f.id === fontFamily) || FONT_OPTIONS[0]).className;
  const widthClass = (WIDTH_OPTIONS.find((w) => w.id === pageWidth) || WIDTH_OPTIONS[1]).className;
  const selectedVoice = elevenVoices.find((v) => v.id === elevenVoice) || null;
  const creditPercent = elevenCredits?.limit
    ? Math.min(100, Math.max(0, (elevenCredits.remaining / elevenCredits.limit) * 100))
    : 0;

  useEffect(() => {
    localStorage.setItem("reader_theme", theme);
    localStorage.setItem("reader_prefs", JSON.stringify({ theme, fontSize, colorFilter, fontFamily, lineHeight, pageWidth }));
  }, [theme, fontSize, colorFilter, fontFamily, lineHeight, pageWidth]);

  const elevenRequestRef = useRef(0);

  // Loads voices, narrator personalities and remaining credits together.
  const loadElevenLabsData = useCallback(async (key) => {
    const requestId = ++elevenRequestRef.current;
    const trimmed = (key || "").trim();
    const isCurrent = () => requestId === elevenRequestRef.current;

    if (!trimmed) {
      setElevenVoices([]);
      setElevenCredits(null);
      setElevenVoiceError("");
      setElevenCreditsError("");
      return;
    }

    setElevenLoadingVoices(true);
    setElevenVoiceError("");
    setElevenCreditsError("");

    const [voicesResult, creditsResult] = await Promise.allSettled([
      fetchElevenLabsVoices(trimmed),
      fetchElevenLabsCredits(trimmed),
    ]);

    if (!isCurrent()) return;

    if (voicesResult.status === "fulfilled") {
      const list = voicesResult.value;
      setElevenVoices(list);
      const stored = getElevenLabsVoiceId();
      if (!stored || !list.some((v) => v.id === stored)) {
        const preferred = pickPreferredVoice(list);
        if (preferred) {
          setElevenVoice(preferred.id);
          setElevenLabsVoiceId(preferred.id, preferred.label);
        }
      }
    } else {
      setElevenVoiceError(voicesResult.reason?.message || "Could not load ElevenLabs voices.");
    }

    if (creditsResult.status === "fulfilled") {
      setElevenCredits(creditsResult.value);
    } else {
      setElevenCreditsError(creditsResult.reason?.message || "Could not load ElevenLabs credits.");
    }

    setElevenLoadingVoices(false);
  }, []);

  // Debounced refresh when the key changes; prefers Natasha with a Russian accent.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadElevenLabsData(elevenKey);
    }, elevenKey.trim() ? 400 : 0);

    return () => clearTimeout(timer);
  }, [elevenKey, loadElevenLabsData]);

  const secondsRef = useRef(0);
  const dirtyRef = useRef(false);
  const saveProgress = async (patch) => {
    if (!book) return;
    try {
      await api.books.update(book.id, patch);
    } catch {}
  };
  const flushSeconds = () => {
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    saveProgress({ reading_seconds: secondsRef.current });
  };

  const { pages, chapters } = useMemo(
    () => (text === null ? { pages: [], chapters: [] } : parseBook(text)),
    [text]
  );
  const totalPages = pages.length;
  const progress = totalPages > 0 ? Math.round(((page + 1) / totalPages) * 100) : 0;
  const currentPageNotes = notes.filter((n) => n.page === page);

  const narrationText = useMemo(
    () => buildNarrationText(getPageText(pages, page), 200),
    [pages, page]
  );

  const markVoiceSaved = (id) =>
    setCachedVoiceIds((prev) => (prev.includes(id) ? prev : [...prev, id]));

  useEffect(() => {
    let cancelled = false;
    setCachedVoiceIds([]);
    if (!narrationText || elevenVoices.length === 0) return undefined;

    findCachedVoiceIds(
      elevenVoices.map((v) => ({
        id: v.id,
        text: applyNarratorPersonality(narrationText, v),
      }))
    ).then((ids) => {
      if (!cancelled) setCachedVoiceIds(ids);
    });

    return () => {
      cancelled = true;
    };
  }, [narrationText, elevenVoices]);

  const loadNotes = async (bookId) => {
    try {
      const list = await api.notes.list(bookId);
      setNotes(list);
      setNotesError("");
    } catch (e) {
      // Table may not exist yet; keep reading usable.
      setNotes([]);
      setNotesError("Notes unavailable. Run supabase/notes.sql in Supabase to enable notes.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const cached = await getCachedBook(id);
      if (cancelled) return;
      if (cached) {
        setBook(cached.meta);
        secondsRef.current = cached.meta.reading_seconds || 0;
        if (typeof cached.meta.reading_page === "number") setPage(cached.meta.reading_page);
        if (typeof cached.meta.bookmarked_page === "number") setBookmarkedPage(cached.meta.bookmarked_page);
        setText(cached.text ?? "");
      }
      try {
        const b = await api.books.get(id);
        if (cancelled) return;
        setBook(b);
        secondsRef.current = b.reading_seconds || 0;
        if (typeof b.reading_page === "number") setPage(b.reading_page);
        if (typeof b.bookmarked_page === "number") setBookmarkedPage(b.bookmarked_page);
        let content = "";
        if (b.text_url) {
          const res = await fetch(b.text_url);
          content = await res.text();
        }
        if (cancelled) return;
        setText(content);
        cacheBook(id, b, content);
        loadNotes(id);
      } catch {
        if (!cached) setOffline(true);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    if (totalPages === 0) return;
    setPage((p) => (p > totalPages - 1 ? totalPages - 1 : p));
  }, [totalPages]);

  useEffect(() => {
    if (!book) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      secondsRef.current += 15;
      dirtyRef.current = true;
    }, 15000);
    const flusher = setInterval(flushSeconds, 60000);
    return () => {
      clearInterval(timer);
      clearInterval(flusher);
      flushSeconds();
    };
  }, [book]);

  useEffect(() => {
    if (totalPages > 0 && page >= totalPages - 1) saveProgress({ completed: true });
  }, [page, totalPages]);

  const goTo = (next) => {
    const p = Math.max(0, Math.min(totalPages - 1, next));
    setPage(p);
    window.scrollTo(0, 0);
    const pct = totalPages > 0 ? Math.round(((p + 1) / totalPages) * 100) : 0;
    saveProgress({ reading_page: p, reading_pct: pct, reading_seconds: secondsRef.current });
  };

  const placeBookmark = () => {
    setBookmarkedPage(page);
    const pct = totalPages > 0 ? Math.round(((page + 1) / totalPages) * 100) : 0;
    saveProgress({ bookmarked_page: page, reading_page: page, reading_pct: pct, reading_seconds: secondsRef.current });
  };

  const startEditNote = (note) => {
    setEditingNoteId(note.id);
    setNoteDraft(note.content || "");
  };

  const cancelNoteEdit = () => {
    setEditingNoteId(null);
    setNoteDraft("");
  };

  const saveNote = async () => {
    const content = noteDraft.trim();
    if (!content || !book) return;
    setSavingNote(true);
    try {
      if (editingNoteId) {
        const updated = await api.notes.update(editingNoteId, { content });
        setNotes((prev) => prev.map((n) => (n.id === editingNoteId ? updated : n)));
      } else {
        const created = await api.notes.create({ book_id: book.id, page, content });
        setNotes((prev) => [...prev, created]);
      }
      setNoteDraft("");
      setEditingNoteId(null);
      setNotesError("");
    } catch (e) {
      setNotesError(e.message || "Could not save note.");
    } finally {
      setSavingNote(false);
    }
  };

  const deleteNote = async (noteId) => {
    try {
      await api.notes.remove(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (editingNoteId === noteId) cancelNoteEdit();
    } catch (e) {
      setNotesError(e.message || "Could not delete note.");
    }
  };

  if (!book) {
    return (
      <div className="min-h-screen bg-[#12100c] flex flex-col items-center justify-center gap-3 px-6 text-center">
        {offline ? (
          <>
            <CloudOff className="w-8 h-8 text-amber-200/50" />
            <p className="font-heading italic text-amber-100/70">You're offline and this book hasn't been cached yet.</p>
            <Link to="/library" className={`text-sm underline ${t.backLink}`}>Back to gallery</Link>
          </>
        ) : (
          <div className="w-8 h-8 border-2 border-amber-200/20 border-t-amber-200/80 rounded-full animate-spin" />
        )}
      </div>
    );
  }

  const isBookmarked = bookmarkedPage === page;

  return (
    <div className={`min-h-screen ${t.root}`}>
      <div className={`sticky top-0 z-10 ${t.topBar}`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
          <Link to="/library" className={`flex items-center gap-2 transition-colors text-sm shrink-0 ${t.backLink}`}>
            <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Gallery</span>
          </Link>
          <div className="flex items-center gap-2 min-w-0">
            <p className={`font-heading text-sm truncate ${t.titleText}`}>{book.title}</p>
            <span className={`text-[11px] shrink-0 ${t.pctText}`}>{progress}%</span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <Button variant="ghost" size="icon" className={`h-8 w-8 ${t.iconBtn}`} onClick={() => setTocOpen(true)} title="Contents">
              <List className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className={`h-8 w-8 ${t.iconBtn}`} onClick={() => setSearchOpen(true)} title="Search this book">
              <Search className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className={`h-8 w-8 ${t.iconBtn} ${notesOpen || currentPageNotes.length ? "text-amber-400" : ""}`} onClick={() => setNotesOpen(true)} title="Notes">
              <StickyNote className="w-4 h-4" />
            </Button>
            <ReadAloud
              pages={pages}
              page={page}
              voice={selectedVoice}
              iconBtnClass={t.iconBtn}
              onSaved={markVoiceSaved}
            />
            <Button variant="ghost" size="icon" className={`h-8 w-8 ${t.iconBtn}`} onClick={() => setSettingsOpen(true)} title="Reading comfort settings">
              <SlidersHorizontal className="w-4 h-4" />
            </Button>
            <AmbientAudio iconBtnClass={t.iconBtn} />
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 ${t.iconBtn} ${isBookmarked ? "text-amber-400" : ""}`}
              onClick={placeBookmark}
              title={isBookmarked ? "Bookmarked" : "Bookmark this page"}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current" : ""}`} />
            </Button>
            <Button variant="ghost" size="icon" className={`h-8 w-8 ${t.iconBtn}`} onClick={() => setFontSize((s) => Math.max(14, s - 1))} title="Smaller text">
              <Minus className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className={`h-8 w-8 ${t.iconBtn}`} onClick={() => setFontSize((s) => Math.min(32, s + 1))} title="Larger text">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <div className={`h-[3px] ${t.progressTrack}`}>
          <div className={`h-full transition-[width] duration-200 ${t.progressFill}`} style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className={`${widthClass} mx-auto px-4 py-10`}>
        <div className="relative">
          {filter.overlay && <div className="absolute inset-0 pointer-events-none rounded-sm z-10 mix-blend-multiply" style={{ backgroundColor: filter.overlay }} />}
          <div className={`relative px-8 md:px-16 py-14 ${t.page}`} style={{ filter: filter.css }}>
            {isBookmarked && (
              <div className="absolute top-0 right-8 w-7 h-14 bg-gradient-to-b from-red-800 to-red-700 shadow-md [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]" />
            )}

            {page === 0 && (
              <header className="text-center mb-12">
                <h1 className={`text-4xl mb-2 ${t.heading}`}>{book.title}</h1>
                {book.author && <p className={t.author}>by {book.author}</p>}
                <div className={`mx-auto mt-6 w-20 h-px ${t.divider}`} />
              </header>
            )}

            {text === null ? (
              <p className={`text-center py-12 ${t.muted}`}>Opening the book...</p>
            ) : totalPages === 0 ? (
              <p className={`text-center py-12 ${t.muted}`}>This book's pages could not be read.</p>
            ) : (
              <WordLookup>
              <article className={`${t.article} ${fontClass}`} style={{ fontSize: `${fontSize}px`, lineHeight }}>
                {pages[page].map((b, i) =>
                  b.type === "heading" ? (
                    <div key={i} className="text-center mt-4 mb-12 first:mt-0">
                      {b.label && (
                        <p
                          className={`uppercase tracking-[0.4em] mb-5 opacity-70 ${t.heading}`}
                          style={{ fontSize: `${Math.round(fontSize * 0.62)}px` }}
                        >
                          {b.label}
                        </p>
                      )}
                      <h2
                        className={`leading-tight ${t.heading}`}
                        style={{ fontSize: `${Math.round(fontSize * 1.55)}px` }}
                      >
                        {b.text}
                      </h2>
                      <div className={`mx-auto mt-6 w-10 h-px ${t.divider}`} />
                    </div>
                  ) : (
                    <p key={i} className={`mb-6 ${page === 0 && i === 0 ? `first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-2 first-letter:leading-[0.85] ${t.dropCap}` : ""}`}>
                      {b.text}
                    </p>
                  )
                )}
              </article>
              </WordLookup>
            )}

            {totalPages > 0 && (
              <div className="mt-12 flex items-center justify-between gap-3">
                <Button
                  variant="ghost"
                  className={`${t.pageNavBtn} font-heading`}
                  disabled={page === 0}
                  onClick={() => goTo(page - 1)}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Previous
                </Button>
                <button onClick={() => setNotesOpen(true)} className={`text-xs ${t.pageNumText} hover:underline underline-offset-4`}>
                  Page {page + 1} of {totalPages}{currentPageNotes.length ? ` · ${currentPageNotes.length} note${currentPageNotes.length === 1 ? "" : "s"}` : ""}
                </button>
                <Button
                  variant="ghost"
                  className={`${t.pageNavBtn} font-heading`}
                  disabled={page >= totalPages - 1}
                  onClick={() => goTo(page + 1)}
                >
                  Next <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <TableOfContents
        open={tocOpen}
        onOpenChange={setTocOpen}
        chapters={chapters}
        totalPages={totalPages}
        currentPage={page}
        onJump={goTo}
        bookTitle={book.title}
      />
      <BookSearch open={searchOpen} onOpenChange={setSearchOpen} pages={pages} onJump={goTo} />

      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent side="right" className="bg-[#1c1610] border-l border-[#3a2f22] text-amber-50 w-[90vw] sm:w-[420px] overflow-y-auto">
          <SheetHeader className="text-left">
            <SheetTitle className="font-heading text-2xl text-amber-100">Reading comfort</SheetTitle>
            <p className="text-xs text-amber-200/40">Adjust colors and layout to reduce eye strain.</p>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-amber-200/50 mb-3">Theme</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(THEMES).map(([key, value]) => (
                  <button
                    key={key}
                    onClick={() => setTheme(key)}
                    className={`px-3 py-2 rounded-sm border text-sm font-heading text-left transition-colors ${theme === key ? "border-amber-300/60 bg-amber-300/10 text-amber-100" : "border-amber-100/15 text-amber-100/70 hover:border-amber-100/35"}`}
                  >
                    {value.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-amber-200/50 mb-3">Color filter</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(COLOR_FILTERS).map(([key, value]) => (
                  <button
                    key={key}
                    onClick={() => setColorFilter(key)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-heading transition-colors ${colorFilter === key ? "border-amber-300/60 bg-amber-300/10 text-amber-100" : "border-amber-100/15 text-amber-100/70 hover:border-amber-100/35"}`}
                  >
                    {value.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-amber-100/40 mt-2">Filters add a gentle tint over the page for comfort.</p>
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-amber-200/50 mb-3">Text-to-speech</p>
              <p className="text-[11px] text-amber-100/45 mb-3">
                Press play in the reader to hear the opening of the page — up to 200 characters, ending at the first period. Every voice reads with its own narrator personality, and the first play saves a clip so replays don't use credits.
              </p>
              <label className="block text-[11px] text-amber-100/60 mb-1" htmlFor="elevenlabs-key">
                ElevenLabs API key
              </label>
              <input
                id="elevenlabs-key"
                type="password"
                value={elevenKey}
                onChange={(e) => {
                  setElevenKey(e.target.value);
                  setElevenLabsApiKey(e.target.value);
                }}
                placeholder="xi-..."
                className="w-full rounded-sm bg-[#12100c] border border-[#3a2f22] px-3 py-2 text-sm text-amber-50 placeholder:text-amber-100/25 focus:outline-none focus:ring-1 focus:ring-amber-300/30"
              />

              <div className="mt-3 rounded-sm border border-amber-100/10 bg-[#18130d] px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-amber-100/60">Credits left</p>
                  <button
                    type="button"
                    onClick={() => loadElevenLabsData(elevenKey)}
                    disabled={elevenLoadingVoices || !elevenKey.trim()}
                    className="text-[11px] text-amber-200/60 hover:text-amber-200 disabled:opacity-40"
                  >
                    {elevenLoadingVoices ? "Checking..." : "Refresh"}
                  </button>
                </div>
                {elevenCreditsError ? (
                  <p className="text-[11px] text-red-300/80 mt-1">{elevenCreditsError}</p>
                ) : elevenCredits ? (
                  <>
                    <p className="text-sm text-amber-50 mt-1 font-heading">
                      {formatCount(elevenCredits.remaining)}{" "}
                      <span className="text-amber-100/40 text-[11px]">/ {formatCount(elevenCredits.limit)} this period</span>
                    </p>
                    <div className="h-1.5 w-full rounded-full bg-amber-100/10 mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-300/70 transition-all"
                        style={{ width: `${creditPercent}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-amber-100/40 mt-1.5">
                      {elevenCredits.tier ? `${elevenCredits.tier} plan` : "ElevenLabs plan"}
                      {formatCreditReset(elevenCredits.resetAt) ? ` · resets ${formatCreditReset(elevenCredits.resetAt)}` : ""}
                      {elevenCredits.overage > 0 ? ` · ${formatCount(elevenCredits.overage)} over` : ""}
                    </p>
                  </>
                ) : (
                  <p className="text-[11px] text-amber-100/40 mt-1">
                    {elevenKey.trim() ? "Checking your balance..." : "Add your key to see your balance."}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between mt-4 mb-2">
                <p className="text-[11px] text-amber-100/40">Voice &amp; narrator</p>
                <button
                  type="button"
                  onClick={() => loadElevenLabsData(elevenKey)}
                  disabled={elevenLoadingVoices || !elevenKey.trim()}
                  className="text-[11px] text-amber-200/60 hover:text-amber-200 disabled:opacity-40"
                >
                  {elevenLoadingVoices ? "Loading..." : "Reload voices"}
                </button>
              </div>

              {elevenVoiceError && (
                <p className="text-[11px] text-red-300/80 mb-2">{elevenVoiceError}</p>
              )}

              {elevenVoices.length > 0 ? (
                <select
                  value={elevenVoice}
                  onChange={(e) => {
                    const chosen = elevenVoices.find((v) => v.id === e.target.value);
                    setElevenVoice(e.target.value);
                    setElevenLabsVoiceId(e.target.value, chosen?.label || "");
                  }}
                  className="w-full rounded-sm bg-[#12100c] border border-[#3a2f22] px-3 py-2 text-sm text-amber-50 focus:outline-none focus:ring-1 focus:ring-amber-300/30"
                >
                  <option value="">Choose a voice...</option>
                  {elevenVoices.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.label}
                      {voice.persona ? ` — ${voice.persona}` : ""}
                      {cachedVoiceIds.includes(voice.id) ? " ✓ Saved" : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-[11px] text-amber-100/40">
                  Add your key and we'll select Natasha (Russian accent) automatically.
                </p>
              )}

              {selectedVoice?.persona && (
                <div className="mt-2 rounded-sm border border-amber-100/10 bg-[#18130d] px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-heading text-amber-100/85">{selectedVoice.persona}</p>
                    {cachedVoiceIds.includes(selectedVoice.id) && (
                      <span className="shrink-0 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2 py-0.5 text-[10px] text-emerald-200/90">
                        ✓ Saved clip
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-amber-100/45 mt-0.5">{selectedVoice.personaDescription}</p>
                </div>
              )}

              <p className="text-[11px] text-amber-100/40 mt-2">
                ✓ Saved means this voice's clip for the current paragraph is stored on this device and replays without using ElevenLabs credits. You can still pick a different voice — each one saves its own clip. Your key is stored only in this browser.
              </p>
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-amber-200/50 mb-3">Font style</p>
              <div className="flex flex-wrap gap-2">
                {FONT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setFontFamily(opt.id)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-heading transition-colors ${fontFamily === opt.id ? "border-amber-300/60 bg-amber-300/10 text-amber-100" : "border-amber-100/15 text-amber-100/70 hover:border-amber-100/35"}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs uppercase tracking-[0.2em] text-amber-200/50">Line spacing</p>
                <span className="text-xs text-amber-100/60">{lineHeight.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="1.4"
                max="2.4"
                step="0.1"
                value={lineHeight}
                onChange={(e) => setLineHeight(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-amber-200/50 mb-3">Page width</p>
              <div className="flex flex-wrap gap-2">
                {WIDTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setPageWidth(opt.id)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-heading transition-colors ${pageWidth === opt.id ? "border-amber-300/60 bg-amber-300/10 text-amber-100" : "border-amber-100/15 text-amber-100/70 hover:border-amber-100/35"}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={notesOpen} onOpenChange={(v) => { setNotesOpen(v); if (!v) cancelNoteEdit(); }}>
        <SheetContent side="right" className={`border-l w-[92vw] sm:w-[460px] overflow-y-auto ${t.notePanel || "bg-[#1c1610] border-[#3a2f22] text-amber-50"}`}>
          <SheetHeader className="text-left">
            <SheetTitle className={`font-heading text-2xl ${t.heading}`}>Notes</SheetTitle>
            <p className={`text-xs ${t.muted}`}>Page {page + 1} · {book.title}</p>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder={editingNoteId ? "Edit your note..." : "Write a note for this page..."}
                className={`min-h-[120px] ${t.noteInput || ""}`}
              />
              <div className="flex items-center gap-2">
                <Button
                  onClick={saveNote}
                  disabled={savingNote || !noteDraft.trim()}
                  className="bg-gradient-to-b from-[#8a6d3b] to-[#6b5330] hover:from-[#9a7d4b] hover:to-[#7b6340] text-amber-50"
                >
                  <Save className="w-4 h-4 mr-2" /> {savingNote ? "Saving..." : editingNoteId ? "Update note" : "Save note"}
                </Button>
                {editingNoteId && (
                  <Button variant="ghost" onClick={cancelNoteEdit} className={t.iconBtn}>
                    <X className="w-4 h-4 mr-1" /> Cancel
                  </Button>
                )}
              </div>
              {notesError && <p className="text-xs text-red-300/80">{notesError}</p>}
            </div>

            <div className={`pt-4 border-t ${theme === "night" || theme === "neon" ? "border-white/10" : "border-black/10"}`}>
              <p className={`text-xs uppercase tracking-[0.2em] mb-3 ${t.muted}`}>On this page</p>
              {currentPageNotes.length === 0 ? (
                <p className={`text-sm ${t.muted}`}>No notes on this page yet.</p>
              ) : (
                <div className="space-y-3">
                  {currentPageNotes.map((note) => (
                    <div key={note.id} className={`rounded-sm border p-3 ${theme === "night" || theme === "neon" ? "border-white/10 bg-white/5" : "border-black/10 bg-black/5"}`}>
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{note.content}</p>
                      <div className="flex items-center gap-3 mt-3">
                        <button onClick={() => startEditNote(note)} className={`text-xs underline underline-offset-4 ${t.muted}`}>Edit</button>
                        <button onClick={() => deleteNote(note.id)} className="text-xs text-red-300/80 underline underline-offset-4 inline-flex items-center gap-1">
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`pt-4 border-t ${theme === "night" || theme === "neon" ? "border-white/10" : "border-black/10"}`}>
              <p className={`text-xs uppercase tracking-[0.2em] mb-3 ${t.muted}`}>All notes in this book</p>
              {notes.length === 0 ? (
                <p className={`text-sm ${t.muted}`}>No notes yet.</p>
              ) : (
                <div className="space-y-2">
                  {notes.map((note) => (
                    <button
                      key={note.id}
                      onClick={() => { goTo(note.page); startEditNote(note); }}
                      className={`w-full text-left rounded-sm border p-3 transition-colors ${theme === "night" || theme === "neon" ? "border-white/10 hover:bg-white/5" : "border-black/10 hover:bg-black/5"}`}
                    >
                      <p className={`text-[11px] mb-1 ${t.muted}`}>Page {note.page + 1}</p>
                      <p className="text-sm line-clamp-2">{note.content}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

