import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

const GUTENDEX = 'https://gutendex.com/books';

function pickTextUrl(formats) {
  return (
    formats['text/plain; charset=utf-8'] ||
    formats['text/plain; charset=us-ascii'] ||
    formats['text/plain'] ||
    null
  );
}

function pickCover(formats) {
  return formats['image/jpeg'] || null;
}

function mapBook(b) {
  return {
    gutenbergId: b.id,
    title: b.title,
    author: b.authors?.[0]?.name || '',
    subjects: (b.subjects || []).slice(0, 3),
    downloads: b.download_count,
    coverUrl: pickCover(b.formats || {}),
    textUrl: pickTextUrl(b.formats || {}),
  };
}

// Project Gutenberg wraps its texts in a licence header/footer — trim it.
function cleanGutenbergText(raw) {
  let text = raw;
  const startMatch = text.match(/\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i);
  if (startMatch) text = text.slice(startMatch.index + startMatch[0].length);
  const endMatch = text.match(/\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i);
  if (endMatch) text = text.slice(0, endMatch.index);
  return text.trim();
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const action = body.action || 'search';

    if (action === 'search') {
      const params = new URLSearchParams({ mime_type: 'text/plain' });
      if (body.query) params.set('search', body.query);
      if (body.topic) params.set('topic', body.topic);
      if (!body.query && !body.topic) params.set('sort', 'popular');

      // Gutendex is flaky — retry a couple of times before giving up.
      let res = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        res = await fetch(`${GUTENDEX}?${params.toString()}`);
        if (res.ok) break;
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
      if (!res || !res.ok) return Response.json({ error: 'The free ebook catalog is busy right now — please try again in a moment.' }, { status: 502 });
      const data = await res.json();
      const results = (data.results || []).map(mapBook).filter((b) => b.textUrl);
      return Response.json({ results });
    }

    if (action === 'import') {
      const { textUrl, title, author, coverUrl, subjects } = body;
      if (!textUrl || !title) return Response.json({ error: 'Missing book details' }, { status: 400 });

      // Gutenberg rejects default agents and redirects /ebooks/ URLs — try mirrors too.
      const candidates = [textUrl];
      const idMatch = textUrl.match(/\/(?:ebooks|cache\/epub)\/(\d+)/);
      if (idMatch) {
        const gid = idMatch[1];
        candidates.push(`https://www.gutenberg.org/cache/epub/${gid}/pg${gid}.txt`);
        candidates.push(`https://gutenberg.pglaf.org/${gid.split('').slice(0, -1).join('/')}/${gid}/${gid}-0.txt`);
      }

      let raw = null;
      for (const url of candidates) {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AmberShelf/1.0)', Accept: 'text/plain,*/*' },
          redirect: 'follow',
        });
        if (res.ok) {
          const body = await res.text();
          if (body && body.length > 500) { raw = body; break; }
        }
      }
      if (!raw) return Response.json({ error: 'Could not download this ebook' }, { status: 502 });
      const text = cleanGutenbergText(raw);

      const textFile = new File([text], 'book.txt', { type: 'text/plain' });
      const { file_url: uploadedTextUrl } = await base44.integrations.Core.UploadFile({ file: textFile });

      const book = await base44.entities.Book.create({
        title,
        author: author || '',
        description: (subjects || []).join(' · '),
        cover_url: coverUrl || '',
        text_url: uploadedTextUrl,
        file_url: textUrl,
      });

      return Response.json({ book });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}