"use client";

import Link from "next/link";
import { useMemo } from "react";

import type { LocalSpectrumStats } from "@/lib/reading-history";
import {
  computePressSpectrumStatsFromCache,
  pickYouVsPressBubble,
  youVsPressCopy,
} from "@/lib/you-vs-press";

type Props = {
  you: LocalSpectrumStats;
  historyVersion?: number;
};

function SpectrumMixBar({ stats }: { stats: LocalSpectrumStats }) {
  const segments = [
    {
      key: "left" as const,
      label: "L",
      pct: stats.leftPct,
      className: "bg-[#8b3a3a] text-white",
    },
    {
      key: "center" as const,
      label: "C",
      pct: stats.centerPct,
      className: "profile-bias-neutral",
    },
    {
      key: "right" as const,
      label: "R",
      pct: stats.rightPct,
      className: "bg-[#3d5a80] text-white",
    },
  ].filter((segment) => segment.pct > 0);

  if (segments.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        Visit Home to load this week&apos;s press mix.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg">
      <div className="flex min-h-9 w-full text-xs font-semibold tabular-nums">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={`flex min-w-0 items-center justify-center px-1 py-1.5 text-center ${segment.className}`}
            style={{ flex: `${Math.max(segment.pct, 8)} 1 0%` }}
          >
            {segment.label} {segment.pct}%
          </div>
        ))}
      </div>
    </div>
  );
}

export function YouVsPressThisWeek({ you, historyVersion = 0 }: Props) {
  const insight = useMemo(() => {
    void historyVersion;
    const press = computePressSpectrumStatsFromCache();
    return pickYouVsPressBubble(you, press);
  }, [historyVersion, you]);

  if (you.storyCount <= 0) return null;

  if (!insight) {
    return (
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          You vs the Bangladesh press this week
        </h3>
        <p className="font-bengali text-sm text-zinc-600 dark:text-zinc-400">
          এ সপ্তাহের প্রেসের সাথে তুলনা করতে{" "}
          <Link href="/" className="text-accent hover:underline">
            হোম ফিড
          </Link>{" "}
          খুলুন।
        </p>
      </div>
    );
  }

  const copy = youVsPressCopy(insight);

  return (
    <section className="space-y-3" aria-labelledby="you-vs-press-heading">
      <header className="space-y-0.5">
        <h3
          id="you-vs-press-heading"
          className="text-sm font-semibold text-zinc-900 dark:text-zinc-50"
        >
          You vs the Bangladesh press this week
        </h3>
        <p className="font-bengali text-sm text-zinc-600 dark:text-zinc-400">
          আপনি বনাম এ সপ্তাহের বাংলাদেশি প্রেস
        </p>
      </header>

      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
          The press
          <span className="ml-1.5 font-normal normal-case tracking-normal text-zinc-400">
            {insight.pressStoryCount} home clusters
          </span>
        </p>
        <SpectrumMixBar stats={insight.press} />
      </div>

      <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">{copy.en}</p>
      <p className="font-bengali text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {copy.bn}
      </p>
    </section>
  );
}
