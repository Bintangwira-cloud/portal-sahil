import React from "react";

export type SurfaceCardPadding = "none" | "sm" | "md" | "lg";
export type SurfaceCardVariant = "default" | "low" | "tinted" | "error";

export interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: SurfaceCardPadding;
  variant?: SurfaceCardVariant;
  interactive?: boolean;
}

const PADDING_MAP: Record<SurfaceCardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

const VARIANT_MAP: Record<SurfaceCardVariant, string> = {
  default:
    "bg-m3-surface border border-m3-outline dark:border-white/5 shadow-m3-card text-m3-onSurface",
  low: "bg-m3-surfaceLow border border-m3-outlineVariant dark:border-white/5 text-m3-onSurface",
  tinted:
    "bg-m3-primaryContainer/50 border border-m3-outline dark:border-white/5 text-m3-onSurface",
  error:
    "bg-m3-errorContainer border border-m3-error/25 text-m3-onErrorContainer",
};

/**
 * Standard M3 Soft-UI container card aligned with Figma `SurfaceCard / Standard`.
 */
export function SurfaceCard({
  children,
  className = "",
  padding = "md",
  variant = "default",
  interactive = false,
  ...rest
}: SurfaceCardProps) {
  const classes = [
    "rounded-m3-card",
    VARIANT_MAP[variant],
    PADDING_MAP[padding],
    interactive
      ? "transition-all duration-200 motion-reduce:transition-none hover:shadow-m3-1"
      : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  );
}
