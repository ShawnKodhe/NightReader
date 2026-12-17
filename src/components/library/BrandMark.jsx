import React from "react";
import { motion } from "framer-motion";
import { Moon } from "lucide-react";

export default function BrandMark() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className="flex flex-col items-center select-none"
    >
      <motion.div
        whileHover={{ scale: 1.04 }}
        transition={{ type: "spring", stiffness: 280, damping: 18 }}
        className="relative group cursor-default"
      >
        {/* warm glow that blooms on hover */}
        <div className="absolute -inset-8 bg-amber-400/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <div className="relative flex items-center gap-3">
          <motion.span
            animate={{ rotate: [0, -7, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            className="text-amber-300/80 drop-shadow-[0_0_8px_rgba(251,191,36,0.35)]"
          >
            <Moon className="w-7 h-7 md:w-9 md:h-9" strokeWidth={1.5} />
          </motion.span>
          <h1 className="font-heading text-5xl md:text-7xl tracking-tight leading-none">
            <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent group-hover:via-amber-300 transition-all duration-500">
              Night
            </span>
            <span className="text-amber-50/90">Reader</span>
          </h1>
        </div>
      </motion.div>
      <p className="mt-3 text-amber-200/50 tracking-[0.35em] uppercase text-[10px] md:text-xs">
        A Refined Digital Library
      </p>
    </motion.div>
  );
}