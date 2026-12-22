"use client";

import { banglaHeaderDateTimeIso, formatBanglaHeaderDate } from "@/lib/bangla-date";

const defaultClassName =
  "block truncate font-bengali text-[11px] leading-snug text-zinc-500 sm:text-xs dark:text-zinc-400";

export function HeaderBanglaDate({
  className,
  inheritFont = false,
}: {
  className?: string;
  inheritFont?: boolean;
}) {
  const now = new Date();

  const resolvedClassName = inheritFont
    ? `block truncate leading-normal font-inherit ${className ?? ""}`.trim()
    : className
      ? `block truncate font-bengali leading-snug ${className}`.trim()
      : defaultClassName;

  return (
    <time
      dateTime={banglaHeaderDateTimeIso(now)}
      suppressHydrationWarning
      className={resolvedClassName}
    >
      {formatBanglaHeaderDate(now)}
    </time>
  );
}
