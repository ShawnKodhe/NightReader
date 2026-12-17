import JSZip from "jszip";

function stripTags(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,noscript").forEach((n) => n.remove());
  // Preserve some block breaks
  doc.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  doc.querySelectorAll("p,div,li,h1,h2,h3,h4,h5,h6,blockquote").forEach((el) => {
    el.prepend(document.createTextNode("\n"));
    el.append(document.createTextNode("\n"));
  });
  return (doc.body?.textContent || "").replace(/\r\n/g, "\n");
}

function normalizeText(text) {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function resolvePath(base, href) {
  if (!href) return "";
  const clean = href.split("#")[0].split("?")[0];
  if (!clean) return "";
  try {
    // Use URL to resolve relative paths; base needs a fake origin
    const baseUrl = new URL(base || "content.opf", "https://x/");
    const url = new URL(clean, baseUrl);
    return decodeURIComponent(url.pathname.replace(/^\//, ""));
  } catch {
    return clean.replace(/^\.\//, "");
  }
}

async function getOpfPath(zip) {
  const containerFile = zip.file("META-INF/container.xml");
  if (!containerFile) return null;
  const xml = await containerFile.async("text");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const rootfile = doc.querySelector("rootfile");
  return rootfile?.getAttribute("full-path") || null;
}

function getManifestAndSpine(opfXml) {
  const doc = new DOMParser().parseFromString(opfXml, "application/xml");
  const manifest = new Map();
  doc.querySelectorAll("manifest > item").forEach((item) => {
    const id = item.getAttribute("id");
    const href = item.getAttribute("href");
    if (id && href) manifest.set(id, href);
  });
  const spine = [];
  doc.querySelectorAll("spine > itemref").forEach((ref) => {
    const idref = ref.getAttribute("idref");
    if (idref) spine.push(idref);
  });
  return { manifest, spine, doc };
}

function guessChapterPaths(zip) {
  const htmlExt = /\.(xhtml|html|htm)$/i;
  return Object.keys(zip.files)
    .filter((name) => !zip.files[name].dir && htmlExt.test(name))
    .filter((name) => !/nav|toc/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
}

export async function extractEpubText(file) {
  const data = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(data);

  let chapterPaths = [];
  let opfPath = await getOpfPath(zip);

  if (opfPath && zip.file(opfPath)) {
    const opfXml = await zip.file(opfPath).async("text");
    const { manifest, spine } = getManifestAndSpine(opfXml);
    if (spine.length > 0) {
      chapterPaths = spine
        .map((id) => manifest.get(id))
        .filter(Boolean)
        .map((href) => resolvePath(opfPath, href));
    }
    // fallback: all html in manifest order
    if (chapterPaths.length === 0) {
      chapterPaths = Array.from(manifest.values()).map((href) => resolvePath(opfPath, href));
    }
  }

  // Fallback: scan zip
  if (chapterPaths.length === 0) {
    chapterPaths = guessChapterPaths(zip);
  }

  // unique, existing
  const seen = new Set();
  chapterPaths = chapterPaths.filter((p) => {
    if (!p || seen.has(p)) return false;
    seen.add(p);
    return !!zip.file(p);
  });

  const parts = [];
  for (const path of chapterPaths) {
    try {
      const raw = await zip.file(path).async("text");
      const text = normalizeText(stripTags(raw));
      if (text) parts.push(text);
    } catch {
      // skip unreadable chapter
    }
  }

  // If spine gave nothing useful, try every html file
  if (parts.length === 0) {
    for (const path of guessChapterPaths(zip)) {
      try {
        const raw = await zip.file(path).async("text");
        const text = normalizeText(stripTags(raw));
        if (text) parts.push(text);
      } catch {}
    }
  }

  const text = normalizeText(parts.join("\n\n"));
  if (!text) throw new Error("Could not extract readable text from this EPUB.");
  return { text, chapters: parts.length };
}
