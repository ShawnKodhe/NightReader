import React, { useRef, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BookUp, Loader2, Sparkles } from "lucide-react";
import { generateCover, generateLocalCover } from "@/lib/coverArt";
import { extractPdfText } from "@/lib/pdfText";
import { extractEpubText } from "@/lib/epubText";

const STEPS = [
  "Placing your book on the desk...",
  "Reading the pages & painting the cover...",
  "Setting it behind glass...",
];

function titleFromFilename(name) {
  return (name || "Untitled Book")
    .replace(/\.(pdf|epub)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getExt(name = "") {
  const m = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : "";
}

async function extractBookText(file) {
  const ext = getExt(file.name);
  const type = (file.type || "").toLowerCase();
  if (ext === "epub" || type.includes("epub")) {
    return await extractEpubText(file);
  }
  return await extractPdfText(file);
}

export default function UploadBook({ onUploaded }) {
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setError("");
    setOpen(true);
    setStep(0);

    try {
      const ext = getExt(file.name);
      if (!["pdf", "epub"].includes(ext)) {
        throw new Error("Please choose a PDF or EPUB file.");
      }

      const title = titleFromFilename(file.name);
      setStep(1);

      const [textResult, coverResult] = await Promise.all([
        extractBookText(file),
        generateCover({ title, author: "", description: "" }).catch(() => null),
      ]);

      const fullText = (textResult?.text || "").trim();
      if (!fullText) throw new Error("Could not extract readable text from this file.");

      const textFile = new File([fullText], `${title}.txt`, { type: "text/plain" });
      const { url: textUrl } = await api.storage.uploadBookFile(textFile, `${title}.txt`);

      let fileUrl = "";
      try {
        const uploadedOriginal = await api.storage.uploadBookFile(file, file.name);
        fileUrl = uploadedOriginal.url;
      } catch {
        // non-fatal; extracted text is the source of truth for reading
      }

      setStep(2);
      await api.books.create({
        title,
        author: "",
        description: ext === "epub" ? "Imported EPUB" : "",
        cover_url: coverResult || generateLocalCover({ title, author: "" }),
        text_url: textUrl,
        file_url: fileUrl,
      });

      setTimeout(() => {
        setOpen(false);
        onUploaded?.();
      }, 400);
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not add this book.");
      setTimeout(() => setOpen(false), 1600);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,application/epub+zip,.pdf,.epub"
        className="hidden"
        onChange={handleFile}
      />
      <Button
        onClick={() => inputRef.current?.click()}
        className="bg-gradient-to-b from-[#8a6d3b] to-[#6b5330] hover:from-[#9a7d4b] hover:to-[#7b6340] text-amber-50 font-heading tracking-wide shadow-lg rounded-sm px-6"
      >
        <BookUp className="w-4 h-4 mr-2" />
        Add a Book
      </Button>

      <Dialog open={open} onOpenChange={(v) => { if (!v && error) setOpen(false); }}>
        <DialogContent className="bg-[#1c1610] border-[#3a2f22] text-amber-50 [&>button]:hidden max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading text-amber-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" /> Curating your book
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {STEPS.map((label, i) => (
              <div key={label} className={`flex items-center gap-3 text-sm transition-opacity ${i <= step ? "opacity-100" : "opacity-30"}`}>
                {i === step && !error ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                ) : (
                  <div className={`w-4 h-4 rounded-full border ${i < step ? "bg-amber-400/80 border-amber-400" : "border-amber-100/30"}`} />
                )}
                <span className="italic text-amber-100/80">{label}</span>
              </div>
            ))}
            {error && <p className="text-sm text-red-300/80 pt-2">{error}</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
