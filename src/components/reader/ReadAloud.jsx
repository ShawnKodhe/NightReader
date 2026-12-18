import React, { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  applyNarratorPersonality,
  buildNarrationText,
  DEFAULT_VOICE,
  getElevenLabsApiKey,
  getElevenLabsVoiceId,
  getPageText,
  getSelectedVoiceLabel,
  synthesizeSpeech,
} from "@/lib/elevenLabs";
import {
  getCachedNarration,
  hasCachedNarration,
  putCachedNarration,
} from "@/lib/narrationCache";

export default function ReadAloud({
  pages,
  page,
  voice = null,
  iconBtnClass = "",
  onSaved,
}) {
  const [state, setState] = useState("idle"); // idle | loading | playing | error
  const [error, setError] = useState("");
  const [cached, setCached] = useState(false);
  const audioRef = useRef(null);
  const objectUrlRef = useRef(null);

  const releaseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => releaseAudio, []);

  // Stop narration when the page changes.
  useEffect(() => {
    releaseAudio();
    setState("idle");
    setError("");
  }, [page]);

  const narrationText = useMemo(
    () => buildNarrationText(getPageText(pages, page), 200),
    [pages, page]
  );

  const voiceId = voice?.id || getElevenLabsVoiceId() || DEFAULT_VOICE.id;
  const voiceProfile = voice || { id: voiceId };
  const requestText = useMemo(
    () => applyNarratorPersonality(narrationText, voiceProfile),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [narrationText, voiceId, voice?.persona, voice?.audioTag]
  );

  // Reflect whether this exact voice + paragraph already has a saved clip.
  useEffect(() => {
    let cancelled = false;
    setCached(false);
    hasCachedNarration(voiceId, requestText).then((saved) => {
      if (!cancelled) setCached(saved);
    });
    return () => {
      cancelled = true;
    };
  }, [voiceId, requestText]);

  const play = async () => {
    if (state === "playing") {
      releaseAudio();
      setState("idle");
      return;
    }
    if (state === "loading") return;

    if (!narrationText) {
      setError("No readable text on this page.");
      setState("error");
      return;
    }

    releaseAudio();
    setState("loading");
    setError("");

    try {
      let blob = await getCachedNarration(voiceId, requestText);
      const usedSavedClip = Boolean(blob);

      if (usedSavedClip) {
        setCached(true);
      } else {
        // A saved clip needs no API key at all — only a new generation does.
        if (!getElevenLabsApiKey()) {
          setError("Add your ElevenLabs API key in Reading comfort → Text-to-speech.");
          setState("error");
          return;
        }

        blob = await synthesizeSpeech(narrationText, {
          apiKey: getElevenLabsApiKey(),
          voiceId,
          voice: voiceProfile,
        });
        const saved = await putCachedNarration(voiceId, requestText, blob);
        if (saved) {
          setCached(true);
          onSaved?.(voiceId);
        }
      }

      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        releaseAudio();
        setState("idle");
      };
      audio.onerror = () => {
        releaseAudio();
        setState("error");
        setError("Audio playback failed.");
      };
      await audio.play();
      setState("playing");
    } catch (e) {
      setState("error");
      setError(e.message || "Could not read this page.");
    }
  };

  const label =
    state === "loading"
      ? "Preparing narration..."
      : state === "playing"
        ? "Stop narration"
        : `Read aloud — ${getSelectedVoiceLabel()}${cached ? " (saved, no credits)" : ""}`;

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className={`h-8 w-8 ${iconBtnClass} ${state === "playing" ? "text-emerald-300" : ""}`}
        onClick={play}
        title={label}
        disabled={state === "loading"}
      >
        {state === "loading" ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : state === "playing" ? (
          <Square className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-4 h-4" />
        )}
      </Button>
      {cached && state !== "playing" && (
        <span className="pointer-events-none absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-300 ring-2 ring-[#12100c]" />
      )}
      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] rounded-sm bg-[#241c12] border border-red-400/30 px-4 py-2 text-xs text-red-200/90 shadow-lg">
          {error}
        </div>
      )}
    </div>
  );
}
