// Gutendex catalog (public-domain books). Browsers can query it directly (CORS-enabled).
// We use it for discovery; imports download the book text client-side then store in Supabase.

const GUTENDEX = "https://gutendex.com/books";
const POOL_CACHE_KEY = "discover_pool_v2";

function pickTextUrl(formats) {
  if (!formats) return null;
  return (
    formats["text/plain; charset=utf-8"] ||
    formats["text/plain; charset=us-ascii"] ||
    formats["text/plain"] ||
    formats["text/plain; charset=iso-8859-1"] ||
    null
  );
}

function pickCover(formats) {
  if (!formats) return null;
  return formats["image/jpeg"] || null;
}

function mapGutendexBook(b) {
  return {
    gutenbergId: b.id,
    title: b.title,
    author: b.authors?.[0]?.name || "Unknown author",
    subjects: (b.subjects || []).slice(0, 6),
    downloads: b.download_count,
    coverUrl: pickCover(b.formats || {}),
    textUrl: pickTextUrl(b.formats || {}),
  };
}

const cover = (id) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`;
const text = (id) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;

export const FEATURED = [
  { gutenbergId: 1342, title: "Pride and Prejudice", author: "Jane Austen", subjects: ["Fiction", "Romance"], coverUrl: cover(1342), textUrl: text(1342) },
  { gutenbergId: 1661, title: "The Adventures of Sherlock Holmes", author: "Arthur Conan Doyle", subjects: ["Mystery", "Fiction", "Detective"], coverUrl: cover(1661), textUrl: text(1661) },
  { gutenbergId: 11, title: "Alice's Adventures in Wonderland", author: "Lewis Carroll", subjects: ["Fantasy", "Fiction", "Children"], coverUrl: cover(11), textUrl: text(11) },
  { gutenbergId: 84, title: "Frankenstein", author: "Mary Wollstonecraft Shelley", subjects: ["Fiction", "Horror", "Science"], coverUrl: cover(84), textUrl: text(84) },
  { gutenbergId: 174, title: "The Picture of Dorian Gray", author: "Oscar Wilde", subjects: ["Fiction", "Philosophy"], coverUrl: cover(174), textUrl: text(174) },
  { gutenbergId: 345, title: "Dracula", author: "Bram Stoker", subjects: ["Fiction", "Horror"], coverUrl: cover(345), textUrl: text(345) },
  { gutenbergId: 46, title: "A Christmas Carol", author: "Charles Dickens", subjects: ["Fiction", "Classics"], coverUrl: cover(46), textUrl: text(46) },
  { gutenbergId: 2701, title: "Moby Dick", author: "Herman Melville", subjects: ["Adventure", "Fiction"], coverUrl: cover(2701), textUrl: text(2701) },
  { gutenbergId: 1232, title: "The Prince", author: "Niccolò Machiavelli", subjects: ["Philosophy", "Politics"], coverUrl: cover(1232), textUrl: text(1232) },
  { gutenbergId: 98, title: "A Tale of Two Cities", author: "Charles Dickens", subjects: ["Fiction", "History"], coverUrl: cover(98), textUrl: text(98) },
  { gutenbergId: 1952, title: "The Yellow Wallpaper", author: "Charlotte Perkins Gilman", subjects: ["Fiction", "Feminism"], coverUrl: cover(1952), textUrl: text(1952) },
  { gutenbergId: 5200, title: "Metamorphosis", author: "Franz Kafka", subjects: ["Fiction", "Philosophy"], coverUrl: cover(5200), textUrl: text(5200) },
];

async function fetchJson(url, { signal, timeoutMs = 9000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) signal.addEventListener("abort", onAbort, { once: true });
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Catalog returned ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", onAbort);
  }
}

export async function fetchPopularPool(pages = 2, { signal } = {}) {
  const reqs = [];
  for (let i = 1; i <= pages; i++) {
    reqs.push(
      fetchJson(`${GUTENDEX}?sort=popular&page=${i}`, { signal, timeoutMs: 10000 }).catch(() => null)
    );
  }
  const datas = await Promise.all(reqs);
  const all = [];
  for (const d of datas) {
    if (d?.results) all.push(...d.results.map(mapGutendexBook));
  }
  return all;
}

export function getCachedPool() {
  try {
    const cached = sessionStorage.getItem(POOL_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

export function cachePool(books) {
  try {
    sessionStorage.setItem(POOL_CACHE_KEY, JSON.stringify(books));
  } catch {
    /* cache full */
  }
}

export async function searchGutendex({ query, topic, pages = 2, signal } = {}) {
  const params = new URLSearchParams();
  if (query) params.set("search", query);
  if (topic) params.set("topic", topic);
  if (!query && !topic) params.set("sort", "popular");

  const pageUrls = [];
  for (let i = 1; i <= pages; i++) {
    const p = new URLSearchParams(params);
    p.set("page", String(i));
    pageUrls.push(`${GUTENDEX}?${p.toString()}`);
  }

  // Fetch first page first for speed, then second.
  const first = await fetchJson(pageUrls[0], { signal, timeoutMs: 9000 }).catch((e) => {
    if (e?.name === "AbortError") throw e;
    return null;
  });
  if (!first) throw new Error("Could not reach the catalog");

  let results = (first.results || []).map(mapGutendexBook);
  if (pages > 1 && first.next) {
    const rest = await Promise.all(
      pageUrls.slice(1).map((u) => fetchJson(u, { signal, timeoutMs: 9000 }).catch(() => null))
    );
    for (const d of rest) {
      if (d?.results) results = results.concat(d.results.map(mapGutendexBook));
    }
  }

  // de-dupe by gutenbergId
  const seen = new Set();
  return results.filter((b) => {
    if (seen.has(b.gutenbergId)) return false;
    seen.add(b.gutenbergId);
    return true;
  });
}

export async function prefetchDiscover() {
  try {
    if (getCachedPool()) return;
    const pool = await fetchPopularPool(2);
    if (pool.length) cachePool(pool);
  } catch {
    /* ignore */
  }
}
