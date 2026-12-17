import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

const cache = new Map();

async function fetchDictionary(word, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
      { signal: controller.signal }
    );
    if (!r.ok) return null;
    const data = await r.json();
    const entry = data[0];
    return {
      defs: entry.meanings.slice(0, 2).map((m) => ({
        pos: m.partOfSpeech,
        def: m.definitions[0]?.definition,
      })),
      phonetic: entry.phonetic,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function lookupWord(word) {
  if (cache.has(word)) return cache.get(word);
  const result = await fetchDictionary(word, 2500);
  if (result) cache.set(word, result);
  return result;
}

function wordAtPoint(x, y) {
  let node, offset;
  if (document.caretRangeFromPoint) {
    const range = document.caretRangeFromPoint(x, y);
    if (!range) return null;
    node = range.startContainer;
    offset = range.startOffset;
  } else if (document.caretPositionFromPoint) {
    const pos = document.caretPositionFromPoint(x, y);
    if (!pos) return null;
    node = pos.offsetNode;
    offset = pos.offset;
  } else return null;

  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  const text = node.textContent;
  const isLetter = (c) => /[a-zA-Z''-]/.test(c);
  if (!isLetter(text[offset]) && !isLetter(text[offset - 1])) return null;
  let start = offset, end = offset;
  while (start > 0 && isLetter(text[start - 1])) start--;
  while (end < text.length && isLetter(text[end])) end++;
  const word = text.slice(start, end).replace(/^['-]+|['-]+$/g, "");
  return word.length > 1 ? word : null;
}

export default function WordLookup({ children }) {
  const timerRef = useRef(null);
  const [lookup, setLookup] = useState(null);
  const [result, setResult] = useState(null);

  const startPress = (x, y) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const word = wordAtPoint(x, y);
      if (word) {
        setLookup({ word, x, y });
        setResult({ loading: true });
      }
    }, 500);
  };
  const cancelPress = () => clearTimeout(timerRef.current);

  useEffect(() => {
    if (!lookup) return;
    let cancelled = false;
    lookupWord(lookup.word.toLowerCase()).then((res) => {
      if (cancelled) return;
      setResult(res || { error: true });
    });
    return () => {
      cancelled = true;
    };
  }, [lookup]);

  useEffect(() => {
    if (!lookup) return;
    const dismiss = () => {
      setLookup(null);
      setResult(null);
    };
    const id = setTimeout(() => {
      window.addEventListener("pointerdown", dismiss);
      window.addEventListener("scroll", dismiss, true);
    }, 50);
    return () => {
      clearTimeout(id);
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [lookup]);

  const popupStyle = lookup
    ? {
        left: Math.min(Math.max(lookup.x, 130), window.innerWidth - 130),
        top: lookup.y > window.innerHeight / 2 ? lookup.y - 12 : lookup.y + 24,
        transform: lookup.y > window.innerHeight / 2 ? "translate(-50%, -100%)" : "translateX(-50%)",
      }
    : {};

  return (
    <div
      onPointerDown={(e) => startPress(e.clientX, e.clientY)}
      onPointerUp={cancelPress}
      onPointerMove={cancelPress}
      onPointerCancel={cancelPress}
      onContextMenu={(e) => e.preventDefault()}
      style={{ WebkitTouchCallout: "none" }}
      className="select-none"
    >
      {children}

      {lookup && (
        <div
          className="fixed z-50 w-[248px] rounded-md bg-[#241c12] border border-amber-200/20 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)] p-4 font-body"
          style={popupStyle}
        >
          <div className="flex items-baseline gap-2 mb-1.5">
            <span className="font-heading text-lg font-semibold text-amber-100 capitalize">{lookup.word}</span>
            {result?.phonetic && <span className="text-xs text-amber-200/50">{result.phonetic}</span>}
          </div>
          {result?.loading ? (
            <div className="flex items-center gap-2 text-sm text-amber-100/60 py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Looking it up...
            </div>
          ) : result?.error ? (
            <p className="text-sm italic text-amber-100/60">No definition found for this word.</p>
          ) : (
            <div className="space-y-2">
              {result?.defs?.map((d, i) => (
                <p key={i} className="text-sm leading-snug text-amber-50/90">
                  <span className="italic text-amber-300/80 mr-1.5">{d.pos}</span>
                  {d.def}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
