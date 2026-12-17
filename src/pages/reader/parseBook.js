// Turns raw extracted text into structured blocks:
//   { type: "heading", label?, text } | { type: "para", text }
// Headings keep the book's own two-part form: a small label ("CHAPTER I")
// above the chapter title ("A Scandal in Bohemia").

const WORD_NUM = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|thirty(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|forty|fifty|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last";
const STRUCT = "chapter|chap\\.?|part|book|volume|vol\\.?|canto|section|letter|act|scene|stave|lesson|essay|story|tale|article";
const NUM = `(?:[0-9]{1,3}|[IVXLCDM]{1,7}|${WORD_NUM})`;
const HEADING_WORD = new RegExp(`^(${STRUCT}|prologue|epilogue|introduction|preface|foreword|afterword|appendix|interlude|conclusion|postscript|dedication)\\b`, "i");
const LABEL_ONLY = new RegExp(`^(${STRUCT})\\s*${NUM}?\\.?$`, "i");
const LABEL_SPLIT = new RegExp(`^((?:${STRUCT})\\s*${NUM})\\s*[.:\\u2014\\u2013-]\\s*(.+)$`, "i");
// "1. The Beginning" / "IV. THE STORM" / "§ 3 Title"
const NUMBERED_TITLE = /^(?:§\s*)?([0-9]{1,3}|[IVXLCDM]{1,7})[.)]\s+([A-Z\u201c"'][^.!?]{1,70})$/;

const clean = (s) => s.trim().replace(/\s+/g, " ");
const titleCase = (s) =>
  s
    .toLowerCase()
    .replace(/(^|[\s(\u201c"'\u2014-])([a-z])/g, (m, p, c) => p + c.toUpperCase());

// Splits raw text into chunks separated by blank lines.
function toChunks(raw) {
  return (raw || "")
    .split(/\n\s*\n+/)
    .map((c) => c.split("\n").map((l) => l.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0);
}

// A chunk is a heading only if it's short, standalone and starts with a
// structural word (or is a bare numeral/roman on its own).
function asHeading(lines) {
  if (lines.length > 3) return null;
  const joined = clean(lines.join(" "));
  if (joined.length > 80) return null;
  if (/[,;:]$/.test(joined)) return null;
  // contents-page rows: "A Scandal in Bohemia .... 12"
  if (/\.{3,}|\s\d{1,4}$/.test(joined) && lines.length === 1 && !LABEL_ONLY.test(joined)) return null;

  const first = clean(lines[0]);
  const isNumeral = /^([0-9]{1,3}|[IVXLCDM]{1,7})\.?$/.test(first);

  if (HEADING_WORD.test(first) || isNumeral) {
    const rest = lines.slice(1).map(clean).join(" ");
    if (LABEL_ONLY.test(first) || isNumeral) {
      const label = first.replace(/\.$/, "").toUpperCase();
      return rest ? { label, text: titleCase(rest) } : { text: label };
    }
    // "CHAPTER I. A Scandal in Bohemia" — split label from title
    const m = first.match(LABEL_SPLIT);
    if (m) return { label: m[1].toUpperCase(), text: titleCase(m[2] + (rest ? " " + rest : "")) };
    if (first.split(" ").length > 12) return null;
    return { text: titleCase(first + (rest ? " " + rest : "")) };
  }

  const nt = lines.length === 1 && first.match(NUMBERED_TITLE);
  if (nt) return { label: nt[1], text: titleCase(nt[2]) };

  // fully capitalised standalone line, e.g. "THE RED-HEADED LEAGUE"
  const letters = joined.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 4 && joined === joined.toUpperCase() && !/[.!?]$/.test(joined) && joined.split(" ").length <= 9) {
    return { text: titleCase(joined) };
  }
  return null;
}

export function parseBlocks(raw) {
  const blocks = [];
  for (const lines of toChunks(raw)) {
    const h = asHeading(lines);
    if (h) {
      blocks.push({ type: "heading", ...h });
      continue;
    }
    // PDFs often glue a heading line (or label + title) onto the body text
    if (lines.length > 2) {
      const head2 = asHeading(lines.slice(0, 2));
      const head1 = asHeading(lines.slice(0, 1));
      const useTwo = head2 && LABEL_ONLY.test(clean(lines[0])) && clean(lines[1]).length < 70;
      const found = useTwo ? head2 : head1 && (HEADING_WORD.test(clean(lines[0])) || NUMBERED_TITLE.test(clean(lines[0]))) ? head1 : null;
      if (found) {
        blocks.push({ type: "heading", ...found });
        const body = clean(lines.slice(useTwo ? 2 : 1).join(" "));
        if (body) blocks.push({ type: "para", text: body });
        continue;
      }
    }
    const text = clean(lines.join(" "));
    if (text) blocks.push({ type: "para", text });
  }

  // Drop headings with no body before the next heading (contents pages,
  // stray numerals) and merge a label heading into the title that follows.
  const out = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "heading") {
      out.push(b);
      continue;
    }
    const next = blocks[i + 1];
    if (next && next.type === "heading") {
      if (!b.label && !next.label && LABEL_ONLY.test(b.text)) {
        out.push({ type: "heading", label: b.text.toUpperCase(), text: next.text });
        i++;
        continue;
      }
      continue; // heading with no content — skip it
    }
    if (!next) continue;
    out.push(b);
  }
  return out;
}

const CHARS_PER_PAGE = 1800;

// Groups blocks into pages; every heading starts a fresh page.
export function paginateBlocks(blocks) {
  const pages = [];
  let current = [];
  let count = 0;

  const flush = () => {
    if (current.length) pages.push(current);
    current = [];
    count = 0;
  };

  for (const b of blocks) {
    if (b.type === "heading") {
      flush();
    } else if (count > 0 && count + b.text.length > CHARS_PER_PAGE) {
      flush();
    }
    current.push(b);
    count += b.text.length;
  }
  flush();
  return pages;
}

export function buildChapters(pages) {
  const chapters = [];
  pages.forEach((blocks, pageIndex) => {
    blocks.forEach((b) => {
      if (b.type === "heading") chapters.push({ label: b.label, title: b.text, page: pageIndex });
    });
  });
  return chapters;
}

// Fallback for books without detectable chapters: split into evenly spaced
// sections, each named after the opening words of its first paragraph.
const PAGES_PER_SECTION = 10;
function autoSections(pages) {
  const sections = [];
  for (let p = 0; p < pages.length; p += PAGES_PER_SECTION) {
    const para = pages[p].find((b) => b.type === "para");
    const words = para ? para.text.split(" ").slice(0, 7).join(" ").replace(/[,;:.]+$/, "") : "";
    sections.push({ label: `SECTION ${sections.length + 1}`, title: words ? `${words}…` : `Page ${p + 1}`, page: p });
  }
  return sections;
}

export function parseBook(raw) {
  const pages = paginateBlocks(parseBlocks(raw));
  let chapters = buildChapters(pages);
  if (chapters.length < 2 && pages.length > PAGES_PER_SECTION) chapters = autoSections(pages);
  return { pages, chapters };
}