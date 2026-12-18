import { NARRATION_MODEL } from "@/lib/elevenLabs";

const CACHE_NAME = "nightreader-narration-v2";
const OLD_CACHE_NAME = "nightreader-narration-v1";
const CACHE_ORIGIN = "https://nightreader.local/narration";
const CACHE_VERSION = 2;

// Fallback for browsers without Web Crypto (e.g. non-secure local origins).
function fallbackHash(value) {
  let h1 = 0x811c9dc5;
  let h2 = 0x1000193;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193);
    h2 = Math.imul(h2 ^ code, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

async function hashValue(value) {
  if (globalThis.crypto?.subtle && typeof TextEncoder !== "undefined") {
    try {
      const bytes = new TextEncoder().encode(value);
      const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
      return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      /* fall through to the simple hash */
    }
  }
  return fallbackHash(value);
}

async function openCache() {
  if (typeof caches === "undefined") return null;
  try {
    // Drop clips generated with the old injected-persona tags and settings.
    await caches.delete(OLD_CACHE_NAME);
    return await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

async function buildRequest(voiceId, text) {
  const fingerprint = JSON.stringify({
    version: CACHE_VERSION,
    model: NARRATION_MODEL,
    voiceId,
    text,
  });
  const hash = await hashValue(fingerprint);
  return `${CACHE_ORIGIN}/${encodeURIComponent(voiceId || "default")}/${hash}.mp3`;
}

/** Returns the cached MP3 blob for this exact voice + narration text, if it exists. */
export async function getCachedNarration(voiceId, text) {
  const cache = await openCache();
  if (!cache || !text) return null;
  try {
    const response = await cache.match(await buildRequest(voiceId, text));
    if (!response || !response.ok) return null;
    return await response.blob();
  } catch {
    return null;
  }
}

/** Saves a generated clip so replaying it never spends ElevenLabs credits again. */
export async function putCachedNarration(voiceId, text, blob) {
  const cache = await openCache();
  if (!cache || !text || !blob) return false;
  try {
    const response = new Response(blob, { headers: { "Content-Type": "audio/mpeg" } });
    await cache.put(await buildRequest(voiceId, text), response);
    return true;
  } catch (error) {
    console.warn("NightReader could not cache this narration clip:", error);
    return false;
  }
}

/** Checks whether one voice's clip is already saved for this text. */
export async function hasCachedNarration(voiceId, text) {
  const cache = await openCache();
  if (!cache || !voiceId || !text) return false;
  try {
    return Boolean(await cache.match(await buildRequest(voiceId, text)));
  } catch {
    return false;
  }
}

/** Returns the IDs of voices that already have a clip saved for their own text. */
export async function findCachedVoiceIds(entries = []) {
  const checks = await Promise.all(
    entries.map(async ({ id, text }) => ({
      id,
      saved: text ? await hasCachedNarration(id, text) : false,
    }))
  );
  return checks.filter((entry) => entry.saved).map((entry) => entry.id);
}
