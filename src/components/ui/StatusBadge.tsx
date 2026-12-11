import React from "react";

export type StatusBadgeVariant =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "error";

export type StatusBadgeSize = "sm" | "md";

export interface StatusBadgeProps {
  children: React.ReactNode;
  variant?: StatusBadgeVariant;
  size?: StatusBadgeSize;
  icon?: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  neutral:
    "bg-m3-surfaceLow text-m3-onSurfaceVariant border border-m3-outline dark:border-white/10",
  primary: "bg-m3-primaryContainer text-m3-onPrimaryContainer",
  success: "bg-m3-secondaryContainer text-m3-onSecondaryContainer",
  warning: "bg-m3-tertiaryContainer text-m3-onTertiaryContainer",
  error: "bg-m3-errorContainer text-m3-onErrorContainer",
};

const SIZE_CLASSES: Record<StatusBadgeSize, string> = {
  sm: "px-2.5 py-0.5 text-xs",
  md: "px-3 py-1 text-xs sm:text-sm",
};

/**
 * Semantic status pill aligned with Figma `Badge / *` variants.
 */
export function StatusBadge({
  children,
  variant = "neutral",
  size = "sm",
  icon,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-m3-full font-semibold whitespace-nowrap leading-tight",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
}
