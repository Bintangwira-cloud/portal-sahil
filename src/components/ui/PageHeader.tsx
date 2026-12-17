import React from "react";

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Standard dashboard page header aligned with Figma `PageHeader / Standard` and UI_STANDARDS.md Step 1.
 */
export function PageHeader({
  title,
  subtitle,
  icon,
  badge,
  actions,
  className = "",
}: PageHeaderProps) {
  return (
    <header
      className={[
        "flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-start gap-3.5 flex-1 min-w-0">
        {icon ? (
          <div className="w-11 h-11 rounded-m3-md bg-m3-primaryContainer text-m3-onPrimaryContainer flex items-center justify-center shrink-0 border border-m3-outline dark:border-white/10">
            {icon}
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-m3-onSurface break-words">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle ? (
            <p className="text-sm text-m3-onSurfaceVariant mt-0.5 leading-relaxed break-words">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2 min-w-0 xl:justify-end">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
