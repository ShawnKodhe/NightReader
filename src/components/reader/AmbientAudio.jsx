import React, { useEffect, useRef, useState } from "react";
import { Music, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { SOUNDS, createAmbience } from "@/components/reader/ambientSounds";

export default function AmbientAudio({ iconBtnClass }) {
  const engineRef = useRef(null);
  const [active, setActive] = useState(null);
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    engineRef.current = createAmbience();
    return () => engineRef.current.stop();
  }, []);

  const toggleSound = (id) => {
    if (active === id) {
      engineRef.current.stop();
      setActive(null);
    } else {
      engineRef.current.play(id, volume);
      setActive(id);
    }
  };

  const changeVolume = ([v]) => {
    setVolume(v);
    engineRef.current.setVolume(v);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`h-8 w-8 ${iconBtnClass} ${active ? "text-amber-400" : ""}`}
          title="Ambient sounds"
        >
          <Music className="w-4 h-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 bg-[#1c1610] border-[#3a2f22] text-amber-50 p-3">
        <p className="font-heading text-sm text-amber-100 mb-2">Ambience</p>
        <div className="space-y-1 mb-3">
          {SOUNDS.map((s) => (
            <button
              key={s.id}
              onClick={() => toggleSound(s.id)}
              className={`w-full text-left text-sm px-2.5 py-1.5 rounded-sm transition-colors ${
                active === s.id
                  ? "bg-amber-400/15 text-amber-300"
                  : "text-amber-100/70 hover:bg-amber-100/10 hover:text-amber-100"
              }`}
            >
              {s.label}
              {active === s.id && <span className="float-right text-xs italic">playing</span>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Volume2 className="w-3.5 h-3.5 text-amber-100/50 shrink-0" />
          <Slider value={[volume]} onValueChange={changeVolume} min={0} max={1} step={0.05} />
        </div>
      </PopoverContent>
    </Popover>
  );
}