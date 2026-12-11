import React from "react";
import Link from "next/link";
import { AlertCircle, Inbox } from "lucide-react";
import { SurfaceCard } from "./SurfaceCard";

export type EmptyStateVariant = "empty" | "error";

export interface EmptyStateProps {
  title: string;
  description?: string;
  variant?: EmptyStateVariant;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  action?: React.ReactNode;
  className?: string;
}

/**
 * Standard empty & error state card aligned with Figma `EmptyState / Standard` and `State · Error`.
 */
export function EmptyState({
  title,
  description,
  variant = "empty",
  icon,
  actionLabel,
  onAction,
  actionHref,
  action,
  className = "",
}: EmptyStateProps) {
  const isError = variant === "error";
  const defaultIcon = isError ? (
    <AlertCircle className="w-6 h-6" aria-hidden="true" />
  ) : (
    <Inbox className="w-6 h-6" aria-hidden="true" />
  );

  const buttonClasses =
    "inline-flex items-center justify-center rounded-m3-md bg-m3-primary px-4 py-2 text-sm font-semibold text-m3-onPrimary hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-m3-primary/50 transition-opacity motion-reduce:transition-none";

  return (
    <SurfaceCard
      variant={isError ? "error" : "default"}
      padding="lg"
      className={["text-center", className].filter(Boolean).join(" ")}
      role={isError ? "alert" : undefined}
    >
      <div className="mx-auto flex max-w-md flex-col items-center gap-3">
        <div
          className={[
            "flex h-12 w-12 items-center justify-center rounded-m3-full",
            isError
              ? "bg-m3-error/15 text-m3-onErrorContainer"
              : "bg-m3-surfaceLow text-m3-onSurfaceVariant",
          ].join(" ")}
        >
          {icon ?? defaultIcon}
        </div>

        <h2
          className={[
            "text-base font-semibold",
            isError ? "text-m3-onErrorContainer" : "text-m3-onSurface",
          ].join(" ")}
        >
          {title}
        </h2>

        {description ? (
          <p
            className={[
              "text-sm leading-relaxed",
              isError ? "text-m3-onErrorContainer/90" : "text-m3-onSurfaceVariant",
            ].join(" ")}
          >
            {description}
          </p>
        ) : null}

        {action ? (
          <div className="mt-1">{action}</div>
        ) : actionLabel && actionHref ? (
          <Link href={actionHref} className={["mt-1", buttonClasses].join(" ")}>
            {actionLabel}
          </Link>
        ) : actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className={["mt-1", buttonClasses].join(" ")}
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
