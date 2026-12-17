import React, { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildNarrationText,
  getElevenLabsApiKey,
  getSelectedVoiceLabel,
  synthesizeSpeech,
} from "@/lib/elevenLabs";

export default function ReadAloud({ pages, page, iconBtnClass = "" }) {
  const [state, setState] = useState("idle"); // idle | loading | playing | error
  const [error, setError] = useState("");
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

  const pageText = useMemo(() => {
    const blocks = pages?.[page] || [];
    return blocks
      .filter((block) => block.type !== "heading")
      .map((block) => block.text || "")
      .join(" ");
  }, [pages, page]);

  const play = async () => {
    if (state === "playing") {
      releaseAudio();
      setState("idle");
      return;
    }
    if (state === "loading") return;

    const text = buildNarrationText(pageText, 200);
    if (!text) {
      setError("No readable text on this page.");
      setState("error");
      return;
    }

    if (!getElevenLabsApiKey()) {
      setError("Add your ElevenLabs API key in Reading comfort → Text-to-speech.");
      setState("error");
      return;
    }

    releaseAudio();
    setState("loading");
    setError("");

    try {
      const url = await synthesizeSpeech(text, { apiKey: getElevenLabsApiKey() });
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
        : `Read aloud — ${getSelectedVoiceLabel()}`;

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
      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] rounded-sm bg-[#241c12] border border-red-400/30 px-4 py-2 text-xs text-red-200/90 shadow-lg">
          {error}
        </div>
      )}
    </div>
  );
}
