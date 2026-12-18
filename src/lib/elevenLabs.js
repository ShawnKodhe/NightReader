const ELEVENLABS_API_ROOT = "https://api.elevenlabs.io";
const ELEVENLABS_API_BASE = `${ELEVENLABS_API_ROOT}/v1`;

// The standard multilingual model respects each voice's own stored settings.
export const NARRATION_MODEL = "eleven_multilingual_v2";
export const COVER_MODEL =
  import.meta.env.VITE_ELEVENLABS_COVER_MODEL || "gemini-2.5-flash-image";
const COVER_ASPECT_RATIO = "3:4";
const COVER_POLL_INTERVAL_MS = 2500;
const COVER_MAX_POLLS = 40;

// Curated narrator list. These are fallback descriptions only — the audio is
// never tagged or re-configured, so ElevenLabs' own voice design comes through.
// The account using the API key must have access to these voice IDs.
const NARRATORS = [
  {
    id: "BpjGufoPiobT79j2vtj4",
    name: "Priyanka",
    persona: "The Hearth-side Storyteller",
    personaDescription: "Warm, intimate and unhurried — like a friend reading beside a fireplace.",
  },
  {
    id: "exsUS4vynmxd379XN4yO",
    name: "Blondie",
    persona: "The Firelight Confidante",
    personaDescription: "Bright, playful and a little mischievous, with a knowing wink in every line.",
  },
  {
    id: "xNtG3W2oqJs0cJZuTyBc",
    name: "Chloe",
    persona: "The Classic Audiobook Reader",
    personaDescription: "Calm, clear and beautifully measured — a steady voice for long chapters.",
  },
  {
    id: "yowh82B72eMNrxcxHgBh",
    name: "Lorenzo Prada",
    persona: "The Cinematic Storyteller",
    personaDescription: "Smooth and dramatic, with the pace of a film trailer and a romantic's flourish.",
  },
  {
    id: "GCPLhb1XrVwcoKUJYcvz",
    name: "Nadya",
    persona: "The Twilight Reader",
    personaDescription: "Soft, sensitive and slightly mysterious — perfect for stories after dark.",
  },
  {
    id: "rl5Q2u6U81iTG1BKztyX",
    name: "Natasha",
    accent: "Russian",
    persona: "The Russian Night Reader",
    personaDescription: "Velvety and steady, with a quiet intensity that keeps you leaning in.",
  },
  {
    id: "qp5KnBkVXn1iOyKYgIDA",
    name: "Sizwe",
    persona: "The Grand Storyteller",
    personaDescription: "Deep, resonant and commanding — a voice made for epics and folklore.",
  },
  {
    id: "7Ojkrcr68EynjSd90VK0",
    name: "Linet",
    persona: "The Serene Guide",
    personaDescription: "Gentle and melodic, soothing the page without ever rushing it.",
  },
  {
    id: "lLiv6eSYaeKgW6Rcs6Ee",
    name: "Elvory",
    persona: "The Dreamweaver",
    personaDescription: "Airy, curious and whimsical, ideal for magic and faraway places.",
  },
  {
    id: "vDyhpISvKaEsK9QtEFlO",
    name: "Dolamade",
    persona: "The Midnight Chronicler",
    personaDescription: "Low and thoughtful, with an atmospheric hush between the sentences.",
  },
  {
    id: "ufIE5LzEQaxC6o6nZyLw",
    name: "Veda Sky",
    persona: "The Celestial Narrator",
    personaDescription: "Reflective and expansive, as if the story is being told under a wide night sky.",
  },
  {
    id: "TC0Zp7WVFzhA8zpTlRqV",
    name: "Aria",
    persona: "The Literary Voice",
    personaDescription: "Poised, articulate and warm — the voice of a well-loved book club host.",
  },
  {
    id: "uYXf8XasLslADfZ2MB4u",
    name: "Hope",
    persona: "The Comfort Reader",
    personaDescription: "Tender and reassuring, turning even hard chapters into something gentle.",
  },
  {
    id: "nOJFAq8zK4cJxtVYzwdl",
    name: "Military Teacher",
    persona: "The Drill Sergeant Narrator",
    personaDescription: "Crisp, decisive and gloriously no-nonsense. Every sentence reports for duty.",
  },
];

// Fallback descriptions for curated voices that ElevenLabs doesn't describe.
const GENERIC_PERSONAS = [
  {
    persona: "The Patient Storyteller",
    personaDescription: "A calm, steady presence that lets the story breathe.",
  },
  {
    persona: "The Nighttime Confidante",
    personaDescription: "Soft and close, as though the page is being read just for you.",
  },
  {
    persona: "The Classic Narrator",
    personaDescription: "Clear, measured and dependable — a timeless audiobook voice.",
  },
  {
    persona: "The Adventurer",
    personaDescription: "Bright and energetic, always ready for the next chapter.",
  },
  {
    persona: "The Mystery Teller",
    personaDescription: "Low and suspenseful, saving the secret until the very last line.",
  },
];

// Natasha remains the default preference.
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

  if (voice.persona) {
    return {
      persona: voice.persona,
      personaDescription: voice.personaDescription || "",
    };
  }

  const byId = NARRATORS.find((n) => n.id === id);
  if (byId) {
    return {
      persona: byId.persona,
      personaDescription: byId.personaDescription,
    };
  }

  const byName = NARRATORS.find((n) => n.name.toLowerCase() === name.toLowerCase());
  if (byName) {
    return {
      persona: byName.persona,
      personaDescription: byName.personaDescription,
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
  const labels = voice?.labels || voice?.sharing?.labels || {};
  const accent = voice?.accent || labels.accent || "";
  const name = voice?.name || "Unnamed voice";
  const id = voice?.voice_id || voice?.id || "";
  const description = voice?.description || voice?.sharing?.description || "";
  const persona = getVoicePersona({ ...voice, id, name });

  return {
    id,
    name,
    accent,
    description,
    category: voice?.category || "",
    // Kept for display only; never sent back as a voice_settings override.
    settings: voice?.settings || null,
    ...persona,
    label: accent ? `${name} (${accent} accent)` : name,
  };
}

function mergeCuratedVoices(apiVoices = []) {
  const apiById = new Map(apiVoices.map((v) => [v.id, v]));

  return NARRATORS.map((narrator) => {
    const api = apiById.get(narrator.id);
    const accent =
      api?.accent || api?.labels?.accent || api?.sharing?.labels?.accent || narrator.accent || "";
    const apiDescription = api?.description || api?.sharing?.description || "";
    const description = apiDescription || narrator.personaDescription;

    return normalizeVoice({
      ...narrator,
      voice_id: narrator.id,
      accent,
      description,
      persona: apiDescription ? "Narrator" : narrator.persona,
      personaDescription: description,
      category: api?.category || "",
      settings: api?.settings || null,
      labels: api?.labels || {},
      sharing: api?.sharing || {},
    });
  });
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

/**
 * The narrator list is exactly the curated voices. ElevenLabs metadata is read
 * for those IDs only, so each voice shows its own accent/description while no
 * extra account voices are added.
 */
export async function fetchElevenLabsVoices(apiKey = getElevenLabsApiKey()) {
  const missing = keyError(apiKey);
  if (missing) throw new Error(missing);

  let apiVoices = [];
  try {
    const params = new URLSearchParams();
    NARRATORS.forEach((n) => params.append("voice_ids", n.id));
    params.set("page_size", "100");
    params.set("include_total_count", "false");
    const res = await fetch(`${ELEVENLABS_API_ROOT}/v2/voices?${params}`, {
      headers: { "xi-api-key": apiKey },
    });
    if (res.ok) {
      const data = await res.json();
      apiVoices = (data?.voices || []).map(normalizeVoice).filter((v) => v.id);
    }
  } catch {
    // Curated voice list still works when voice metadata is unavailable.
  }

  return mergeCuratedVoices(apiVoices);
}

function subscriptionSummary(data = {}) {
  const sub = data.subscription || data;
  const used = Math.max(0, Number(sub.character_count) || 0);
  const limit = Math.max(0, Number(sub.character_limit) || 0);

  return {
    used,
    limit,
    remaining: Math.max(limit - used, 0),
    overage: Math.max(used - limit, 0),
    tier: sub.tier || "",
    resetAt: Number(sub.next_character_count_reset_unix) || 0,
  };
}

/**
 * Remaining credits = character_limit - character_count. Both user endpoints
 * require the `user_read` scope, which restricted keys often don't have, so try
 * both and give an actionable message instead of blaming the whole key.
 */
export async function fetchElevenLabsCredits(apiKey = getElevenLabsApiKey()) {
  const missing = keyError(apiKey);
  if (missing) throw new Error(missing);

  const failures = [];
  for (const path of ["/user/subscription", "/user"]) {
    const res = await fetch(`${ELEVENLABS_API_BASE}${path}`, {
      headers: { "xi-api-key": apiKey },
    });

    if (res.ok) {
      return subscriptionSummary(await res.json());
    }

    const detail = await readError(res, "");
    failures.push({ status: res.status, detail });
    if (res.status !== 401 && res.status !== 403) break;
  }

  if (failures.some((f) => f.status === 401 || f.status === 403)) {
    throw new Error(
      "ElevenLabs didn't allow the credits lookup. Usually the key is restricted: in ElevenLabs → Developers → API Keys, give it 'User: Read' access (or turn off restrictions) and refresh. If you rotated the key, update it below. Voices and playback can still work with a restricted key."
    );
  }

  const first = failures[0] || { status: "unknown", detail: "" };
  throw new Error(`Could not load ElevenLabs credits (${first.status}). ${first.detail}`.trim());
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

/**
 * Sends the page text unchanged. No audio tags and no voice_settings override:
 * ElevenLabs applies each voice's own stored settings, accent and rhythm.
 */
export async function synthesizeSpeech(text, { apiKey, voiceId } = {}) {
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
      model_id: NARRATION_MODEL,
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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Starts an ElevenLabs image generation and polls until the signed content URL
 * is ready. The caller should download that URL promptly — it expires in about
 * an hour and must not be stored as the book's cover URL.
 */
export async function generateElevenLabsImage(
  prompt,
  { apiKey = getElevenLabsApiKey(), modelId = COVER_MODEL, onStatus } = {}
) {
  const missing = keyError(apiKey);
  if (missing) throw new Error(missing);
  if (!prompt || !prompt.trim()) throw new Error("Describe the cover before generating it.");

  const res = await fetch(`${ELEVENLABS_API_BASE}/flows/image`, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model_id: modelId,
      prompt: prompt.trim(),
      aspect_ratio: COVER_ASPECT_RATIO,
    }),
  });

  if (!res.ok) {
    const detail = await readError(res, "");
    throw new Error(
      res.status === 401
        ? "ElevenLabs rejected the API key. Check the key in Reading comfort."
        : res.status === 402
          ? "ElevenLabs image generation needs a Pro plan or above with Image & Video enabled."
          : res.status === 403
            ? "This key needs the Image & Video (Flows) permission in ElevenLabs."
            : `ElevenLabs cover request failed (${res.status}). ${detail}`.trim()
    );
  }

  const { id } = await res.json();
  if (!id) throw new Error("ElevenLabs did not return a generation ID.");
  onStatus?.("queued");

  for (let attempt = 0; attempt < COVER_MAX_POLLS; attempt += 1) {
    await wait(COVER_POLL_INTERVAL_MS);

    const check = await fetch(
      `${ELEVENLABS_API_BASE}/flows/image/${encodeURIComponent(id)}`,
      { headers: { "xi-api-key": apiKey } }
    );
    if (!check.ok) {
      const detail = await readError(check, "");
      throw new Error(`Could not check cover generation (${check.status}). ${detail}`.trim());
    }

    const data = await check.json();
    if (data.status === "completed" && data.content_url) {
      onStatus?.("ready");
      return {
        id,
        url: data.content_url,
        mimeType: data.content_mime_type || "image/png",
      };
    }
    if (data.status === "failed") {
      throw new Error(
        `Cover generation failed: ${data.error_message || data.failure_reason || "unknown reason"}`
      );
    }
    onStatus?.(data.status || "generating");
  }

  throw new Error("Cover generation timed out. Try painting again.");
}
