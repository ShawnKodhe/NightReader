import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import BookCard from "@/components/library/BookCard";
import UploadBook from "@/components/library/UploadBook";
import CollectionBar from "@/components/library/CollectionBar";
import ReadingDashboard from "@/components/library/ReadingDashboard";
import BrandMark from "@/components/library/BrandMark";
import SiteFooter from "@/components/SiteFooter";
import { Library as LibraryIcon, CloudOff, Compass, LogOut } from "lucide-react";
import { cacheBookList, getCachedBookList, isOnline } from "@/lib/offlineCache";
import { prefetchDiscover } from "@/lib/discoverCache";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";

export default function Library() {
  const [books, setBooks] = useState(null);
  const [collections, setCollections] = useState([]);
  const [selected, setSelected] = useState("all");
  const { logout, user } = useAuth();

  const loadBooks = async () => {
    try {
      const list = await api.books.list();
      setBooks(list);
      cacheBookList(list);
    } catch {
      const cached = await getCachedBookList();
      setBooks(cached.length ? cached : []);
    }
  };

  const loadCollections = async () => {
    try {
      const list = await api.collections.list();
      setCollections(list);
    } catch {
      setCollections([]);
    }
  };

  const refresh = () => {
    loadBooks();
    loadCollections();
  };

  useEffect(() => {
    refresh();
    prefetchDiscover();
  }, []);

  const visibleBooks = books === null ? null : selected === "all" ? books : books.filter((b) => b.collection_id === selected);

  return (
    <div className="min-h-screen bg-[#12100c] bg-[radial-gradient(ellipse_at_top,rgba(120,90,40,0.15),transparent_60%)]">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="flex justify-end mb-4">
          <div className="flex items-center gap-3 text-xs text-amber-100/50">
            {user?.email && <span className="hidden sm:inline">{user.email}</span>}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => logout(true)}
              className="text-amber-100/60 hover:text-amber-100 hover:bg-amber-100/10 h-8"
            >
              <LogOut className="w-3.5 h-3.5 mr-1.5" /> Log out
            </Button>
          </div>
        </div>

        <header className="text-center mb-16">
          <BrandMark />
          <div className="mx-auto mt-6 w-24 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent mb-8" />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <UploadBook onUploaded={loadBooks} />
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 px-6 h-9 rounded-sm border border-amber-100/20 text-amber-100/70 hover:text-amber-100 hover:border-amber-100/40 font-heading tracking-wide text-sm transition-colors"
            >
              <Compass className="w-4 h-4" /> Discover Free Books
            </Link>
          </div>
        </header>

        {books !== null && books.length > 0 && <ReadingDashboard books={books} />}

        <CollectionBar collections={collections} selected={selected} onSelect={setSelected} onChanged={refresh} />

        {visibleBooks === null ? (
          <div className="flex justify-center py-24">
            <div className="w-8 h-8 border-2 border-amber-200/20 border-t-amber-200/80 rounded-full animate-spin" />
          </div>
        ) : !isOnline() && visibleBooks.length > 0 ? (
          <>
            <div className="flex items-center justify-center gap-2 mb-8 text-amber-200/50 text-xs">
              <CloudOff className="w-3.5 h-3.5" /> Offline - showing cached books
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-8 gap-y-14">
              {visibleBooks.map((book, i) => (
                <BookCard key={book.id} book={book} index={i} collections={collections} onChanged={refresh} />
              ))}
            </div>
          </>
        ) : visibleBooks.length === 0 ? (
          <div className="text-center py-24 text-amber-100/40">
            <LibraryIcon className="w-10 h-10 mx-auto mb-4 opacity-50" />
            {selected === "all" ? (
              <>
                <p className="font-heading text-xl italic">The gallery walls await their first piece.</p>
                <p className="text-sm mt-2">Upload a PDF to begin your collection.</p>
              </>
            ) : (
              <p className="font-heading text-xl italic">No books in this collection yet.</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-8 gap-y-14">
            {visibleBooks.map((book, i) => (
              <BookCard key={book.id} book={book} index={i} collections={collections} onChanged={refresh} />
            ))}
          </div>
        )}
        <SiteFooter />
      </div>
    </div>
  );
}
