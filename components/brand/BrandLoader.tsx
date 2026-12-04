"use client";

import { motion } from "framer-motion";
import { BrandSymbol } from "@/components/brand/BrandSymbol";
import { cn } from "@/lib/utils";

export function BrandLoader({
  label = "Loading Exchora...",
  fullScreen = false,
  className,
}: {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4",
        fullScreen ? "min-h-screen bg-[#F7F9FA]" : "min-h-[280px] w-full py-12",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center">
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.12, 0.35] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute h-16 w-16 rounded-2xl border border-[#18A999]/40 bg-[#18A999]/10"
        />
        <motion.div
          animate={{ scale: [0.98, 1.03, 0.98] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="relative rounded-2xl border border-[#E5EBEF] bg-white p-3 shadow-sm"
        >
          <BrandSymbol size="md" />
        </motion.div>
      </div>
      <p className="text-sm font-medium tracking-tight text-[#718096]">{label}</p>
    </div>
  );
}

