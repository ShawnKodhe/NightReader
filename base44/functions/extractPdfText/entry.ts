import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { extractText, getDocumentProxy } from 'npm:unpdf@0.12.1';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { file_url } = await req.json();
    if (!file_url) return Response.json({ error: 'file_url is required' }, { status: 400 });

    const res = await fetch(file_url);
    if (!res.ok) return Response.json({ error: 'Could not download the file' }, { status: 400 });
    const buffer = await res.arrayBuffer();

    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: false });

    // join pages with blank lines so paragraphs stay separated
    const fullText = (Array.isArray(text) ? text : [text]).join('\n\n');

    return Response.json({ text: fullText, pages: pdf.numPages });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}