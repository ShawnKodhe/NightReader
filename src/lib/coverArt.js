// Cover generation.
// Uses ElevenLabs image generation with the same API key as read-aloud, then
// stores the finished image in Supabase Storage so it doesn't expire. Falls
// back to a local generated SVG cover when AI generation is unavailable.

import { api } from "@/lib/api";
import { generateElevenLabsImage } from "@/lib/elevenLabs";

function esc(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hashSeed(str = "") {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function pickPalette(seed) {
  const palettes = [
    ["#2a1a12", "#6b3f2a", "#d9a45a", "#f3deb4"],
    ["#111827", "#334155", "#93c5fd", "#e5eefc"],
    ["#1a1022", "#5b2a6b", "#d58adf", "#f7e8fb"],
    ["#102117", "#2f6a4f", "#9ad3a8", "#e8f7ec"],
    ["#22160d", "#7a4b24", "#f0b45e", "#fff1d6"],
    ["#1c1410", "#6a3a2f", "#e09a7a", "#fdeee6"],
  ];
  return palettes[seed % palettes.length];
}

function wrapTitle(title = "Untitled", maxChars = 16, maxLines = 4) {
  const words = String(title).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (test.length <= maxChars) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w.length > maxChars ? w.slice(0, maxChars - 1) + "…" : w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === 0) lines.push("Untitled");
  if (words.length > 0) {
    const used = lines.join(" ").split(/\s+/).filter(Boolean).length;
    if (used < words.length && lines.length) {
      lines[lines.length - 1] = lines[lines.length - 1].replace(/[ .…]+$/, "") + "…";
    }
  }
  return lines.slice(0, maxLines);
}

export function generateLocalCover(book = {}) {
  const title = (book.title || "Untitled Book").trim();
  const author = (book.author || "").trim();
  const seed = hashSeed(`${title}|${author}`);
  const [bg, bg2, accent, paper] = pickPalette(seed);
  const lines = wrapTitle(title, 15, 4);
  const authorLine = author ? esc(author.length > 28 ? author.slice(0, 27) + "…" : author) : "";
  const titleY = 320 - ((lines.length - 1) * 46) / 2;
  const titleSvg = lines
    .map((line, i) => `<text x="300" y="${titleY + i * 46}" text-anchor="middle" font-size="40" font-family="Georgia, 'Times New Roman', serif" fill="${paper}" font-weight="700">${esc(line)}</text>`)
    .join("");
  const deco = (seed % 3) === 0
    ? `<circle cx="300" cy="430" r="92" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
       <circle cx="300" cy="430" r="72" fill="none" stroke="${accent}" stroke-opacity="0.2" stroke-width="1.5"/>`
    : (seed % 3) === 1
    ? `<path d="M220 500 L300 380 L380 500 Z" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
       <path d="M250 500 L300 420 L350 500 Z" fill="none" stroke="${accent}" stroke-opacity="0.2" stroke-width="1.5"/>`
    : `<rect x="220" y="360" width="160" height="160" rx="6" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-width="2"/>
       <path d="M240 440h120M300 380v120" stroke="${accent}" stroke-opacity="0.2" stroke-width="1.5"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg2}"/>
      <stop offset="100%" stop-color="${bg}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="35%" r="60%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <filter id="noise"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 0.05"/></feComponentTransfer></filter>
  </defs>
  <rect width="600" height="900" fill="url(#bg)"/>
  <rect width="600" height="900" fill="url(#glow)"/>
  <rect x="28" y="28" width="544" height="844" rx="2" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="42" y="42" width="516" height="816" rx="1" fill="none" stroke="${accent}" stroke-opacity="0.2" stroke-width="1"/>
  <rect width="600" height="900" filter="url(#noise)" opacity="0.35"/>
  ${deco}
  ${titleSvg}
  ${authorLine ? `<text x="300" y="610" text-anchor="middle" font-size="20" font-family="Georgia, 'Times New Roman', serif" fill="${paper}" fill-opacity="0.8" font-style="italic">${authorLine}</text>` : ""}
  <line x1="220" y1="650" x2="380" y2="650" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/>
  <text x="300" y="700" text-anchor="middle" font-size="13" font-family="Georgia, 'Times New Roman', serif" fill="${accent}" fill-opacity="0.8" letter-spacing="8">NIGHTREADER</text>
</svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function coverPrompt({ title, author, description, subjects }) {
  const subject = (subjects || []).slice(0, 3).join(", ");
  return [
    `A rare, museum-quality book cover painting for "${title}"${author ? ` by ${author}` : ""}.`,
    description ? `${description}.` : "",
    subject ? `Themes: ${subject}.` : "",
    "Rich oil painting style, warm candlelight tones, deep amber and umber palette, gold leaf accents,",
    "aged antique masterpiece aesthetic, single centered symbolic illustration, ornate thin border,",
    "portrait book cover composition, no lettering, no words, and no text overlays.",
  ]
    .filter(Boolean)
    .join(" ");
}

// ElevenLabs returns a signed URL that expires in about an hour. Download it
// and save it to the covers bucket so the book keeps its artwork.
async function persistGeneratedCover(url, mimeType, title) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download the generated cover (${res.status}).`);

  const blob = await res.blob();
  const type = blob.type || mimeType || "image/png";
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[type] || "png";
  const file = new File([blob], `cover.${ext}`, { type });
  const { url: savedUrl } = await api.storage.uploadCover(file, `${title || "book"}-cover`);
  return savedUrl;
}

/**
 * Generates a cover with ElevenLabs. Returns a permanently stored AI cover URL
 * when available, otherwise (or on failure) a local SVG data URL when fallback
 * is enabled. `onStatus` and `onError` let the UI show progress and problems.
 */
export async function generateCover(book, { fallback = true, onStatus, onError } = {}) {
  const details = book || {};
  try {
    const generated = await generateElevenLabsImage(coverPrompt(details), { onStatus });
    return await persistGeneratedCover(generated.url, generated.mimeType, details.title);
  } catch (e) {
    console.warn("ElevenLabs cover generation failed:", e);
    onError?.(e);
  }
  return fallback ? generateLocalCover(details) : null;
}
