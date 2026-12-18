const ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1";

export const NARRATION_MODEL = "eleven_v3";
export const NARRATION_STABILITY = 0.45;

// Curated narrator personalities, including the voices added for NightReader.
// The IDs are ElevenLabs voice IDs; the account using the API key must have access to them.
const NARRATORS = [
  {
    id: "BpjGufoPiobT79j2vtj4",
    name: "Priyanka",
    persona: "The Hearth-side Storyteller",
    personaDescription: "Warm, intimate and unhurried — like a friend reading beside a fireplace.",
    audioTag: "[Warm, intimate narration]",
  },
  {
    id: "exsUS4vynmxd379XN4yO",
    name: "Blondie",
    persona: "The Firelight Confidante",
    personaDescription: "Bright, playful and a little mischievous, with a knowing wink in every line.",
    audioTag: "[Bright, mischievous narration]",
  },
  {
    id: "xNtG3W2oqJs0cJZuTyBc",
    name: "Chloe",
    persona: "The Classic Audiobook Reader",
    personaDescription: "Calm, clear and beautifully measured — a steady voice for long chapters.",
    audioTag: "[Calm, clear narration]",
  },
  {
    id: "yowh82B72eMNrxcxHgBh",
    name: "Lorenzo Prada",
    persona: "The Cinematic Storyteller",
    personaDescription: "Smooth and dramatic, with the pace of a film trailer and a romantic's flourish.",
    audioTag: "[Smooth, dramatic narration]",
  },
  {
    id: "GCPLhb1XrVwcoKUJYcvz",
    name: "Nadya",
    persona: "The Twilight Reader",
    personaDescription: "Soft, sensitive and slightly mysterious — perfect for stories after dark.",
    audioTag: "[Soft, mysterious narration]",
  },
  {
    id: "rl5Q2u6U81iTG1BKztyX",
    name: "Natasha",
    accent: "Russian",
    persona: "The Russian Night Reader",
    personaDescription: "Velvety and steady, with a quiet intensity that keeps you leaning in.",
    audioTag: "[Gentle, steady narration]",
  },
  {
    id: "qp5KnBkVXn1iOyKYgIDA",
    name: "Sizwe",
    persona: "The Grand Storyteller",
    personaDescription: "Deep, resonant and commanding — a voice made for epics and folklore.",
    audioTag: "[Deep, resonant narration]",
  },
  {
    id: "7Ojkrcr68EynjSd90VK0",
    name: "Linet",
    persona: "The Serene Guide",
    personaDescription: "Gentle and melodic, soothing the page without ever rushing it.",
    audioTag: "[Serene, soothing narration]",
  },
  {
    id: "lLiv6eSYaeKgW6Rcs6Ee",
    name: "Elvory",
    persona: "The Dreamweaver",
    personaDescription: "Airy, curious and whimsical, ideal for magic and faraway places.",
    audioTag: "[Curious, dreamy narration]",
  },
  {
    id: "vDyhpISvKaEsK9QtEFlO",
    name: "Dolamade",
    persona: "The Midnight Chronicler",
    personaDescription: "Low and thoughtful, with an atmospheric hush between the sentences.",
    audioTag: "[Low, thoughtful narration]",
  },
  {
    id: "ufIE5LzEQaxC6o6nZyLw",
    name: "Veda Sky",
    persona: "The Celestial Narrator",
    personaDescription: "Reflective and expansive, as if the story is being told under a wide night sky.",
    audioTag: "[Reflective, awed narration]",
  },
  {
    id: "TC0Zp7WVFzhA8zpTlRqV",
    name: "Aria",
    persona: "The Literary Voice",
    personaDescription: "Poised, articulate and warm — the voice of a well-loved book club host.",
    audioTag: "[Poised, literary narration]",
  },
  {
    id: "uYXf8XasLslADfZ2MB4u",
    name: "Hope",
    persona: "The Comfort Reader",
    personaDescription: "Tender and reassuring, turning even hard chapters into something gentle.",
    audioTag: "[Tender, reassuring narration]",
  },
  {
    id: "nOJFAq8zK4cJxtVYzwdl",
    name: "Military Teacher",
    persona: "The Drill Sergeant Narrator",
    personaDescription: "Crisp, decisive and gloriously no-nonsense. Every sentence reports for duty.",
    audioTag: "[Firm, crisp narration]",
  },
];

// Applied to any voice that isn't in the curated list, so every voice still has a character.
const GENERIC_PERSONAS = [
  {
    persona: "The Patient Storyteller",
    personaDescription: "A calm, steady presence that lets the story breathe.",
    audioTag: "[Calm, unhurried narration]",
  },
  {
    persona: "The Nighttime Confidante",
    personaDescription: "Soft and close, as though the page is being read just for you.",
    audioTag: "[Soft, intimate narration]",
  },
  {
    persona: "The Classic Narrator",
    personaDescription: "Clear, measured and dependable — a timeless audiobook voice.",
    audioTag: "[Clear, measured narration]",
  },
  {
    persona: "The Adventurer",
    personaDescription: "Bright and energetic, always ready for the next chapter.",
    audioTag: "[Bright, energetic narration]",
  },
  {
    persona: "The Mystery Teller",
    personaDescription: "Low and suspenseful, saving the secret until the very last line.",
    audioTag: "[Low, suspenseful narration]",
  },
];

// Natasha remains the default preference; the full list is merged from the account.
export const DEFAULT_VOICE = {
  id: "rl5Q2u6U81iTG1BKztyX",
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

function hashString(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

function getVoicePersona(voice = {}) {
  const id = voice.id || voice.voice_id || "";
  const name = String(voice.name || "");

  if (voice.persona && voice.audioTag) {
    return {
      persona: voice.persona,
      personaDescription: voice.personaDescription || "",
      audioTag: voice.audioTag,
    };
  }

  const byId = NARRATORS.find((n) => n.id === id);
  if (byId) {
    return {
      persona: byId.persona,
      personaDescription: byId.personaDescription,
      audioTag: byId.audioTag,
    };
  }

  const byName = NARRATORS.find((n) => n.name.toLowerCase() === name.toLowerCase());
  if (byName) {
    return {
      persona: byName.persona,
      personaDescription: byName.personaDescription,
      audioTag: byName.audioTag,
    };
  }

  return GENERIC_PERSONAS[hashString(`${id}|${name}`) % GENERIC_PERSONAS.length];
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
  const accent = voice?.accent || labels.accent || "";
  const name = voice?.name || "Unnamed voice";
  const id = voice?.voice_id || voice?.id || "";
  const persona = getVoicePersona({ ...voice, id, name });

  return {
    id,
    name,
    accent,
    description: voice?.description || "",
    category: voice?.category || "",
    ...persona,
    label: accent ? `${name} (${accent} accent)` : name,
  };
}

function mergeCuratedVoices(apiVoices = []) {
  const apiById = new Map(apiVoices.map((v) => [v.id, v]));

  const curated = NARRATORS.map((narrator) => {
    const api = apiById.get(narrator.id);
    return normalizeVoice({
      ...narrator,
      voice_id: narrator.id,
      accent: narrator.accent || api?.accent || "",
      description: api?.description || narrator.personaDescription,
      category: api?.category || "",
      labels: api?.labels || {},
    });
  });

  const curatedIds = new Set(curated.map((v) => v.id));
  return [...curated, ...apiVoices.filter((v) => !curatedIds.has(v.id))];
}

function readError(res, fallback) {
  return res.json
    ? res.json().then((data) => data?.detail?.message || data?.message || fallback).catch(() => fallback)
    : Promise.resolve(fallback);
}

function keyError(apiKey) {
  return apiKey
    ? ""
    : "Add your ElevenLabs API key in Reading comfort → Text-to-speech.";
}

/** Fetches the voices available to this API key, merged with the curated narrators. */
export async function fetchElevenLabsVoices(apiKey = getElevenLabsApiKey()) {
  const missing = keyError(apiKey);
  if (missing) throw new Error(missing);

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
  return mergeCuratedVoices((data?.voices || []).map(normalizeVoice).filter((v) => v.id));
}

/**
 * ElevenLabs reports subscription usage in characters; Credits remaining is
 * character_limit minus character_count for the current billing period.
 */
export async function fetchElevenLabsCredits(apiKey = getElevenLabsApiKey()) {
  const missing = keyError(apiKey);
  if (missing) throw new Error(missing);

  const res = await fetch(`${ELEVENLABS_API_BASE}/user/subscription`, {
    headers: { "xi-api-key": apiKey },
  });

  if (!res.ok) {
    const detail = await readError(res, `Request failed (${res.status})`);
    throw new Error(
      res.status === 401
        ? "ElevenLabs rejected the API key. Check the key in Reading comfort."
        : res.status === 403
          ? "This key can't read subscription details. Allow the 'User: Read' permission."
          : `Could not load ElevenLabs credits (${res.status}). ${detail}`.trim()
    );
  }

  const data = await res.json();
  const used = Math.max(0, Number(data.character_count) || 0);
  const limit = Math.max(0, Number(data.character_limit) || 0);

  return {
    used,
    limit,
    remaining: Math.max(limit - used, 0),
    overage: Math.max(used - limit, 0),
    tier: data.tier || "",
    resetAt: Number(data.next_character_count_reset_unix) || 0,
  };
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
  if (!id) {
    return `${DEFAULT_VOICE.name} — ${getVoicePersona(DEFAULT_VOICE).persona}`;
  }
  const base = safeLocalGet("elevenlabs_voice_label") || `Voice ${id.slice(0, 8)}`;
  const persona = getVoicePersona({ id, name: base }).persona;
  return base.includes(persona) ? base : `${base} — ${persona}`;
}

/** Resolves the stored voice ID, or discovers Natasha/Russian from the account. */
export async function ensureElevenLabsVoice(apiKey = getElevenLabsApiKey()) {
  const stored = getElevenLabsVoiceId();
  if (stored) {
    const known = NARRATORS.find((n) => n.id === stored);
    return known ? { ...normalizeVoice({ ...known, voice_id: stored }), id: stored } : { id: stored };
  }

  const voices = await fetchElevenLabsVoices(apiKey);
  const chosen = pickPreferredVoice(voices);
  if (!chosen) throw new Error("No voices found in your ElevenLabs account.");
  setElevenLabsVoiceId(chosen.id, chosen.label);
  return chosen;
}

/** Flattens a parsed page into the text used for narration and cache keys. */
export function getPageText(pages, page) {
  const blocks = pages?.[page] || [];
  return blocks
    .filter((block) => block.type !== "heading")
    .map((block) => block.text || "")
    .join(" ");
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

/** Adds the voice's narrator personality tag to the text sent to ElevenLabs. */
export function applyNarratorPersonality(text, voice) {
  const tag = getVoicePersona(voice || {}).audioTag;
  return tag ? `${tag} ${text}` : text;
}

export async function synthesizeSpeech(text, { apiKey, voiceId, voice } = {}) {
  const key = apiKey || getElevenLabsApiKey();
  const missing = keyError(key);
  if (missing) {
    throw new Error(missing);
  }
  if (!text || !text.trim()) {
    throw new Error("There is no text to read on this page.");
  }

  const resolved =
    voiceId && voiceId !== LEGACY_VOICE_ID
      ? { id: voiceId, voice }
      : await ensureElevenLabsVoice(key);

  const selectedVoice = resolved.voice || { id: resolved.id };
  const url = `${ELEVENLABS_API_BASE}/text-to-speech/${encodeURIComponent(resolved.id)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text: applyNarratorPersonality(text, selectedVoice),
      model_id: NARRATION_MODEL,
      voice_settings: {
        stability: NARRATION_STABILITY,
      },
    }),
  });

  if (!res.ok) {
    const detail = await readError(res, "");
    throw new Error(
      res.status === 401
        ? "ElevenLabs rejected the API key. Check the key in Reading comfort."
        : res.status === 402
          ? "ElevenLabs credits are exhausted. Check Text-to-speech for your remaining credits."
          : res.status === 404
            ? `ElevenLabs voice not found (${resolved.id}). Add the voice to your ElevenLabs library first.`
            : `ElevenLabs request failed (${res.status}). ${detail}`.trim()
    );
  }

  return res.blob();
}
