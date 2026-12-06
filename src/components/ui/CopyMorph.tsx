"use client";

import { Check, Copy } from "lucide-react";

interface CopyMorphProps {
  copied: boolean;
  label?: string;
  copiedLabel?: string;
  iconClassName?: string;
  labelClassName?: string;
  copiedLabelClassName?: string;
  strokeWidth?: number;
}

/**
 * Animasi copy-morph: ikon Copy bermorfosis menjadi Checkmark
 * dan teks label menggulung ke atas menampilkan status tersalin.
 */
export function CopyMorph({
  copied,
  label = "Salin WA",
  copiedLabel = "Tersalin",
  iconClassName = "w-3.5 h-3.5",
  labelClassName = "",
  copiedLabelClassName = "",
  strokeWidth = 1.75,
}: CopyMorphProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`relative inline-flex items-center justify-center shrink-0 ${iconClassName}`} aria-hidden="true">
        <Copy
          strokeWidth={strokeWidth}
          className={`absolute inset-0 w-full h-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            copied ? "opacity-0 scale-50 rotate-45 blur-[1px]" : "opacity-100 scale-100 rotate-0 blur-0"
          }`}
        />
        <Check
          strokeWidth={strokeWidth}
          className={`absolute inset-0 w-full h-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            copied ? "opacity-100 scale-100 rotate-0 blur-0" : "opacity-0 scale-50 -rotate-45 blur-[1px]"
          }`}
        />
      </span>
      <span className="inline-grid overflow-hidden leading-tight">
        <span
          className={`col-start-1 row-start-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${labelClassName} ${
            copied ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100"
          }`}
          aria-hidden={copied}
        >
          {label}
        </span>
        <span
          className={`col-start-1 row-start-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${copiedLabelClassName} ${
            copied ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
          }`}
          aria-hidden={!copied}
        >
          {copiedLabel}
        </span>
      </span>
    </span>
  );
}
