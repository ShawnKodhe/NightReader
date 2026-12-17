import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";

const PANELS = 7;

export default function Welcome() {
  const navigate = useNavigate();
  const [entering, setEntering] = useState(false);

  const enter = () => {
    if (entering) return;
    setEntering(true);
    setTimeout(() => navigate("/library"), 1500);
  };

  return (
    <div
      className="relative min-h-screen overflow-hidden cursor-pointer bg-[#0b0a08] select-none"
      onClick={enter}
    >
      {/* revealed candlelit interior (hidden behind the door until it opens) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(150,100,45,0.40),rgba(18,14,10,1)_72%)]" />
      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-amber-400/25 blur-3xl"
        animate={entering ? { scale: 2.4, opacity: 1 } : { scale: 1, opacity: 0.45 }}
        transition={{ duration: 1.3, ease: "easeOut" }}
      />
      <motion.p
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-heading italic text-amber-100/70 text-xl whitespace-nowrap"
        initial={{ opacity: 0 }}
        animate={entering ? { opacity: 1, y: -8 } : { opacity: 0 }}
        transition={{ delay: 0.5, duration: 0.8 }}
      >
        Welcome in.
      </motion.p>

      {/* content sitting on the door face */}
      <motion.div
        className="relative z-40 min-h-screen flex flex-col items-center justify-center px-6 text-center"
        animate={entering ? { opacity: 0, y: -30 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* candle flame */}
        <motion.div
          animate={entering ? { scale: 1.8, y: -10 } : { scale: [1, 1.09, 1] }}
          transition={entering ? { duration: 1, ease: "easeOut" } : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="relative mb-10"
        >
          <div className="w-7 h-12 mx-auto rounded-full bg-gradient-to-t from-amber-700 via-amber-400 to-amber-200 blur-[2px] [clip-path:polygon(50%_0,100%_45%,75%_100%,25%_100%,0_45%)]" />
          <div className="w-2.5 h-6 mx-auto -mt-9 rounded-full bg-amber-100/90 blur-[1px]" />
        </motion.div>

        <h1 className="font-heading text-6xl md:text-8xl tracking-tight leading-none">
          <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent">
            Night
          </span>
          <span className="text-amber-50/90">Reader</span>
        </h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: entering ? 0 : 1 }}
          transition={{ delay: 0.8, duration: 1 }}
          className="mt-5 font-heading italic text-amber-100/60 text-lg md:text-xl"
        >
          A library that reads by candlelight.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: entering ? 0 : 1 }}
          transition={{ delay: 1.4, duration: 0.8 }}
          className="mt-14 flex items-center gap-3 text-amber-200/70 text-xs tracking-[0.3em] uppercase"
        >
          <span className="w-8 h-px bg-amber-300/40" />
          Tap to open
          <span className="w-8 h-px bg-amber-300/40" />
        </motion.div>
      </motion.div>

      {/* garage door — segmented panels that lift upward to reveal the interior */}
      <div className="absolute inset-0 z-30 pointer-events-none">
        {Array.from({ length: PANELS }).map((_, i) => {
          const top = (i / PANELS) * 100;
          const height = 100 / PANELS + 0.5; // slight overlap to avoid seams during motion
          const isBottom = i === PANELS - 1;
          return (
            <motion.div
              key={i}
              className="absolute left-0 w-full"
              style={{ top: `${top}%`, height: `${height}%` }}
              initial={{ y: 0 }}
              animate={entering ? { y: "-106%" } : { y: 0 }}
              transition={{
                duration: 1.2,
                delay: (PANELS - 1 - i) * 0.05, // bottom slats lift first, rolling up
                ease: [0.45, 0, 0.2, 1],
              }}
            >
              <div className="relative w-full h-full bg-gradient-to-b from-[#1c1714] via-[#15110d] to-[#0e0b08] border-b border-amber-950/60 shadow-[inset_0_2px_0_rgba(255,200,120,0.06),inset_0_-2px_0_rgba(0,0,0,0.5)]" />
              {isBottom && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-16 h-1.5 rounded-full bg-amber-900/70 shadow-[0_0_6px_rgba(0,0,0,0.6)]" />
              )}
            </motion.div>
          );
        })}
      </div>

      {/* top rail where the door tucks away */}
      <div className="absolute top-0 left-0 right-0 h-2 z-30 bg-gradient-to-b from-black/70 to-transparent pointer-events-none" />

      {/* discreet links so first-time visitors can reach About / Contact */}
      <div
        className="absolute bottom-5 left-0 right-0 z-50 flex items-center justify-center gap-6 text-xs font-heading tracking-wide text-amber-100/40"
        onClick={(e) => e.stopPropagation()}
      >
        <Link to="/about" className="hover:text-amber-100/80 transition-colors">About</Link>
        <Link to="/contact" className="hover:text-amber-100/80 transition-colors">Contact</Link>
      </div>
    </div>
  );
}