import React, { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, X } from "lucide-react";

const chipBase = "px-4 py-1.5 rounded-full text-sm font-heading tracking-wide transition-colors cursor-pointer border";

export default function CollectionBar({ collections, selected, onSelect, onChanged }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const createCollection = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.collections.create({ name: name.trim() });
    setName("");
    setOpen(false);
    onChanged();
  };

  const deleteCollection = async (e, col) => {
    e.stopPropagation();
    if (!window.confirm(`Remove the "${col.name}" collection? Books in it will stay in your library.`)) return;
    await api.books.updateManyByCollection(col.id, { collection_id: null });
    await api.collections.remove(col.id);
    if (selected === col.id) onSelect("all");
    onChanged();
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 mb-12">
      <button
        onClick={() => onSelect("all")}
        className={`${chipBase} ${selected === "all" ? "bg-amber-300/20 border-amber-300/60 text-amber-100" : "border-amber-100/15 text-amber-100/50 hover:text-amber-100/80"}`}
      >
        All Books
      </button>
      {collections.map((col) => (
        <button
          key={col.id}
          onClick={() => onSelect(col.id)}
          className={`${chipBase} group flex items-center gap-1.5 ${selected === col.id ? "bg-amber-300/20 border-amber-300/60 text-amber-100" : "border-amber-100/15 text-amber-100/50 hover:text-amber-100/80"}`}
        >
          {col.name}
          <X
            className="w-3 h-3 opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity"
            onClick={(e) => deleteCollection(e, col)}
          />
        </button>
      ))}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="rounded-full text-amber-200/60 hover:text-amber-100 hover:bg-amber-100/10 h-8"
      >
        <Plus className="w-4 h-4 mr-1" /> New Collection
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[#1c1610] border-[#3a2f22] text-amber-50 max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading text-amber-100">New Collection</DialogTitle>
          </DialogHeader>
          <form onSubmit={createCollection} className="flex gap-2">
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Gothic Horror, To Read..."
              className="bg-[#12100c] border-[#3a2f22] text-amber-50 placeholder:text-amber-100/30"
            />
            <Button type="submit" className="bg-gradient-to-b from-[#8a6d3b] to-[#6b5330] hover:from-[#9a7d4b] hover:to-[#7b6340] text-amber-50">
              Create
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
