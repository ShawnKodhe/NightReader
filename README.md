# NightReader

NightReader is a React + Supabase reading app for building a personal digital library. Upload PDFs, import free public-domain classics, and read them in a warm, distraction-free gallery.

## Features

- Email/password auth and Google OAuth via Supabase Auth
- Per-user library stored in Supabase Postgres
- PDF/EPUB upload: text extracted in-browser, stored in Supabase Storage
- Discover/import public-domain books from Project Gutenberg
- Reader with themes, bookmarks, progress tracking, TOC, search, and word lookup
- In-book notes (per page) saved to Supabase
- Reading comfort controls: multiple themes, color filters, font style, line spacing, page width
- Read aloud with ElevenLabs (prefers Natasha with a Russian accent), narrating up to 200 characters ending at the first period
- Generated narration clips are cached per voice and paragraph, so replays use no ElevenLabs credits; saved voices are marked in Text-to-speech
- Curated narrator list including Priyanka, Blondie, Chloe, Lorenzo Prada, Nadya, Natasha, Sizwe, Linet, Elvory, Dolamade, Veda Sky, Aria, Hope, and Military Teacher — playback uses each voice's own ElevenLabs settings, accent and rhythm
- ElevenLabs credit balance (remaining credits and reset date) shown in the Text-to-speech settings
- Offline-friendly reading for previously cached books
- Optional AI cover generation via ElevenLabs, saved permanently in Supabase Storage

## Tech

- React 18 + Vite
- Supabase (`@supabase/supabase-js`) for auth, database, and storage
- Tailwind CSS + Radix UI
- `pdfjs-dist` for client-side PDF text extraction
- `@base44/sdk` (optional Base44 platform client; cover art uses ElevenLabs)

## Setup

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project

Create a project at https://supabase.com and copy your project URL and anon key.

Create `.env.local`:

```bash
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY

# Optional: Base44 platform config (no longer used for cover art)
VITE_BASE44_APP_ID=your_base44_app_id
VITE_BASE44_APP_BASE_URL=https://your-app.base44.app

# Optional: ElevenLabs key for read-aloud and AI cover art (or enter it in Reading comfort)
VITE_ELEVENLABS_API_KEY=your_elevenlabs_api_key

# Optional: image model for AI cover art (default: gemini-2.5-flash-image)
VITE_ELEVENLABS_COVER_MODEL=gemini-2.5-flash-image
```

`.env.example` is tracked — keep real keys in `.env.local` (or Vercel environment variables) only.

### 3. Create database tables and storage

Run the SQL in [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.

This creates:
- `public.collections`, `public.books`, and `public.notes` tables (with per-user RLS)
- `books` and `covers` storage buckets + storage policies

If you already ran an older schema before notes were added, run [`supabase/notes.sql`](./supabase/notes.sql).

Notes:
- Buckets are set to public for simple reading. If you want fully private files, make buckets private and switch the app to signed URLs.
- For Google sign-in, enable the Google provider in Supabase Auth and add your local/dev URLs to the redirect allow list.

### 4. Run

```bash
npm run dev
```

## Scripts

- `npm run dev` - start dev server
- `npm run build` - production build
- `npm run lint` - lint
- `npm run typecheck` - typecheck JS config

## Deploy to Vercel

This repo includes a [`vercel.json`](./vercel.json) configured for a Vite SPA (build to `dist` and client-side routing rewrites).

1. Import the repository in Vercel.
2. Keep the default Vite settings (or use the ones from `vercel.json`):
   - Build command: `npm run build`
   - Output directory: `dist`
3. Add the required environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - Optional: `VITE_ELEVENLABS_API_KEY` (read-aloud and cover art), `VITE_ELEVENLABS_COVER_MODEL`, `VITE_BASE44_APP_ID`, `VITE_BASE44_APP_BASE_URL`
4. Deploy.

After deploy, add your Vercel site URL to the Supabase Auth redirect allow list (needed for Google sign-in and password reset links).

## Project structure

- `supabase/schema.sql` - Supabase database/storage SQL
- `supabase/notes.sql` - incremental notes table migration
- `src/lib/supabaseClient.js` - Supabase client
- `src/lib/api.js` - data access layer (books, collections, notes, storage)
- `src/lib/AuthContext.jsx` - auth state
- `src/lib/base44Client.js` - Base44 platform client (not used for cover art)
- `src/lib/elevenLabs.js` - ElevenLabs voices, narration, credits and image generation helper
- `src/lib/narrationCache.js` - cached narration clips (Cache Storage API)
- `src/components/reader/ReadAloud.jsx` - reader play button for narration
- `src/pages/` - route pages (Library, Reader, Discover, auth)
- `src/components/` - UI and feature components

## Notes

- **AI cover generation** uses ElevenLabs with the same API key as read-aloud (Reader → Reading comfort → Text-to-speech, or `VITE_ELEVENLABS_API_KEY`). It requires a Pro plan or above with Image & Video/Flows permission; the model defaults to `gemini-2.5-flash-image` and can be changed with `VITE_ELEVENLABS_COVER_MODEL`. Generation is asynchronous (create → poll), and the short-lived signed output URL is downloaded and uploaded to the Supabase `covers` bucket so the artwork persists. If generation fails or no key is set, books fall back to a typographic SVG cover and the cover button shows why.
- **Read aloud** needs an ElevenLabs API key. Enter it in Reader → Reading comfort → Text-to-speech (stored only in this browser), or set `VITE_ELEVENLABS_API_KEY`. The voice list contains only the 14 curated narrators (ending with Military Teacher) — account voices aren't shown — and automatically prefers Natasha with a Russian accent. Curated voice IDs are listed in `src/lib/elevenLabs.js`; they must be available to your ElevenLabs account to play. The Text-to-speech panel shows credits remaining (`character_limit - character_count`), plan tier and reset date from `/v1/user/subscription` (with `/v1/user` as a fallback). **Reading credits requires the `User: Read` scope on your key** — restricted keys that only allow Voices/Text-to-Speech will show an actionable message instead of a balance. Narration uses ElevenLabs' multilingual model with the page text unchanged; no personality tags or `voice_settings` overrides are sent, so each voice keeps its own ElevenLabs accent, persona and rhythm. The first generation of a voice + paragraph is saved in the browser via Cache Storage; replays of that same clip are read locally and spend no credits, and saved voices are marked with ✓ Saved in the voice list. Each voice is cached separately, so switching to another voice still works and creates its own saved clip. The key is sent directly from the browser to ElevenLabs, so use a personal/local key and avoid a shared production key.
- **Word lookup** uses the public dictionary API.
