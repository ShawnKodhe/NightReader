import React from "react";
import { api } from "@/lib/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FolderPlus, Check } from "lucide-react";

export default function CollectionMenu({ book, collections, onChanged }) {
  const assign = async (collectionId) => {
    await api.books.update(book.id, { collection_id: collectionId });
    onChanged();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          onClick={(e) => e.preventDefault()}
          className="absolute top-5 right-5 z-10 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-amber-100/70 hover:text-amber-100 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
          title="Add to collection"
        >
          <FolderPlus className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-[#1c1610] border-[#3a2f22] text-amber-50">
        <DropdownMenuLabel className="font-heading text-amber-100/70">Add to collection</DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-[#3a2f22]" />
        {collections.length === 0 && (
          <DropdownMenuItem disabled className="text-amber-100/40 italic">
            No collections yet
          </DropdownMenuItem>
        )}
        {collections.map((col) => (
          <DropdownMenuItem
            key={col.id}
            onClick={(e) => { e.preventDefault(); assign(col.id); }}
            className="focus:bg-amber-100/10 focus:text-amber-50 cursor-pointer"
          >
            <span className="flex-1">{col.name}</span>
            {book.collection_id === col.id && <Check className="w-4 h-4 text-amber-300" />}
          </DropdownMenuItem>
        ))}
        {book.collection_id && (
          <>
            <DropdownMenuSeparator className="bg-[#3a2f22]" />
            <DropdownMenuItem
              onClick={(e) => { e.preventDefault(); assign(null); }}
              className="focus:bg-amber-100/10 focus:text-amber-50 cursor-pointer text-amber-100/60"
            >
              Remove from collection
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
