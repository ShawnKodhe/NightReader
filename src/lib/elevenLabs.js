const ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1";

// This is a preference, not a hardcoded voice ID. ElevenLabs voice IDs are
// account/library specific, so we look up the real ID from the user's account.
export const DEFAULT_VOICE = {
  id: "",
  name: "Natasha",
  label: "Natasha (Russian accent)",
  accent: "Russian",
};

const LEGACY_VOICE_ID = "natasha";

function safeLocalGet(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function safeLocalSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

export function getElevenLabsApiKey() {
  return (
    safeLocalGet("elevenlabs_api_key") ||
    import.meta.env.VITE_ELEVENLABS_API_KEY ||
    ""
  );
}

export function setElevenLabsApiKey(key) {
  safeLocalSet("elevenlabs_api_key", (key || "").trim());
}

export function getElevenLabsVoiceId() {
  const id = safeLocalGet("elevenlabs_voice_id");
  return id && id !== LEGACY_VOICE_ID ? id : "";
}

export function setElevenLabsVoiceId(id, label = "") {
  safeLocalSet("elevenlabs_voice_id", id && id !== LEGACY_VOICE_ID ? id : "");
  safeLocalSet("elevenlabs_voice_label", label || "");
}

export function normalizeVoice(voice) {
  const labels = voice?.labels || {};
  const accent = labels.accent || "";
  const name = voice?.name || "Unnamed voice";
  return {
    id: voice?.voice_id || "",
    name,
    accent,
    description: voice?.description || "",
    category: voice?.category || "",
    label: accent ? `${name} (${accent} accent)` : name,
  };
}

function readError(res, fallback) {
  return res.json
    ? res.json().then((data) => data?.detail?.message || data?.message || fallback).catch(() => fallback)
    : Promise.resolve(fallback);
}

/** Fetches the voices available to this API key. */
export async function fetchElevenLabsVoices(apiKey = getElevenLabsApiKey()) {
  if (!apiKey) throw new Error("Add your ElevenLabs API key in Reading comfort → Text-to-speech.");

  const res = await fetch(`${ELEVENLABS_API_BASE}/voices`, {
    headers: { "xi-api-key": apiKey },
  });

  if (!res.ok) {
    const detail = await readError(res, `Request failed (${res.status})`);
    throw new Error(
      res.status === 401
        ? "ElevenLabs rejected the API key. Check the key in Reading comfort."
        : `Could not load ElevenLabs voices (${res.status}). ${detail}`.trim()
    );
  }

  const data = await res.json();
  return (data?.voices || []).map(normalizeVoice).filter((v) => v.id);
}

/** Prefers Natasha with a Russian accent, then any Natasha, then any Russian-accented voice. */
export function pickPreferredVoice(voices = []) {
  const haystack = (v) => `${v.name} ${v.accent} ${v.description}`.toLowerCase();
  const natashaRu = voices.find((v) => /natasha/i.test(v.name) && /russian/i.test(haystack(v)));
  if (natashaRu) return natashaRu;
  const natasha = voices.find((v) => /natasha/i.test(v.name));
  if (natasha) return natasha;
  const russian = voices.find((v) => /russian/i.test(haystack(v)));
  if (russian) return russian;
  return voices[0] || null;
}

export function getSelectedVoiceLabel() {
  const id = getElevenLabsVoiceId();
  if (!id) return DEFAULT_VOICE.label;
  return safeLocalGet("elevenlabs_voice_label") || `Voice ${id.slice(0, 8)}`;
}

/** Resolves the stored voice ID, or discovers Natasha/Russian from the account. */
export async function ensureElevenLabsVoice(apiKey = getElevenLabsApiKey()) {
  const stored = getElevenLabsVoiceId();
  if (stored) return { id: stored, label: getSelectedVoiceLabel() };

  const voices = await fetchElevenLabsVoices(apiKey);
  const chosen = pickPreferredVoice(voices);
  if (!chosen) throw new Error("No voices found in your ElevenLabs account.");
  setElevenLabsVoiceId(chosen.id, chosen.label);
  return chosen;
}

/**
 * Builds the narration sample:
 * - starts at the beginning of the current page
 * - takes at most `maxChars` characters (default 200)
 * - ends at the sentence period within that window (falls back to the window)
 */
export function buildNarrationText(rawText, maxChars = 200) {
  const source = String(rawText || "")
    .replace(/\s+/g, " ")
    .replace(/\*\*\*.*?\*\*\*/gi, " ")
    .trim();
  if (!source) return "";

  const window = source.slice(0, maxChars);

  // End at the first real sentence period, so abbreviations like "Mr." don't cut it off.
  const chars = [...window];
  for (let i = 20; i < chars.length; i += 1) {
    if (chars[i] === "." && (i === chars.length - 1 || /\s/.test(chars[i + 1]))) {
      return chars.slice(0, i + 1).join("").trim();
    }
  }

  // Otherwise end at the last period in the window so the sample isn't mid-word.
  const lastPeriod = window.lastIndexOf(".");
  if (lastPeriod >= 20) return window.slice(0, lastPeriod + 1).trim();

  return window.trim();
}

export async function synthesizeSpeech(text, { apiKey, voiceId } = {}) {
  const key = apiKey || getElevenLabsApiKey();
  if (!key) {
    throw new Error("Add your ElevenLabs API key in Reading comfort → Text-to-speech.");
  }
  if (!text || !text.trim()) {
    throw new Error("There is no text to read on this page.");
  }

  const resolved =
    voiceId && voiceId !== LEGACY_VOICE_ID
      ? { id: voiceId }
      : await ensureElevenLabsVoice(key);

  const url = `${ELEVENLABS_API_BASE}/text-to-speech/${encodeURIComponent(resolved.id)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        style: 0.2,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok) {
    const detail = await readError(res, "");
    throw new Error(
      res.status === 401
        ? "ElevenLabs rejected the API key. Check the key in Reading comfort."
        : res.status === 404
          ? `ElevenLabs voice not found (${resolved.id}). Reload voices in Reading comfort.`
          : `ElevenLabs request failed (${res.status}). ${detail}`.trim()
    );
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
