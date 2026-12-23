"use client";

import Link from "next/link";
import { useMemo } from "react";

import { formatIntegerBn } from "@/lib/bn-numerals";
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
      label: "বাম",
      pct: stats.leftPct,
      className: "bg-[#8b3a3a] text-white",
    },
    {
      key: "center" as const,
      label: "কেন্দ্র",
      pct: stats.centerPct,
      className: "profile-bias-neutral",
    },
    {
      key: "right" as const,
      label: "ডান",
      pct: stats.rightPct,
      className: "bg-[#3d5a80] text-white",
    },
  ].filter((segment) => segment.pct > 0);

  if (segments.length === 0) {
    return (
      <p className="font-bengali rounded-lg border border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        এ সপ্তাহের প্রেসের মিশ্রণ দেখতে হোম খুলুন।
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg">
      <div className="font-bengali flex min-h-9 w-full text-xs font-semibold tabular-nums">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={`flex min-w-0 items-center justify-center px-1 py-1.5 text-center ${segment.className}`}
            style={{ flex: `${Math.max(segment.pct, 8)} 1 0%` }}
          >
            {segment.label} {formatIntegerBn(segment.pct)}%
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
        <h3
          className="font-bengali text-sm font-semibold text-zinc-900 dark:text-zinc-50"
        >
          আপনি বনাম এ সপ্তাহের বাংলাদেশি প্রেস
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
      <h3
        id="you-vs-press-heading"
        className="font-bengali text-sm font-semibold text-zinc-900 dark:text-zinc-50"
      >
        আপনি বনাম এ সপ্তাহের বাংলাদেশি প্রেস
      </h3>

      <div className="space-y-2">
        <p className="font-bengali text-[11px] font-semibold text-zinc-500">
          প্রেস
          <span className="ml-1.5 font-normal text-zinc-400">
            {formatIntegerBn(insight.pressStoryCount)}টি হোম ক্লাস্টার
          </span>
        </p>
        <SpectrumMixBar stats={insight.press} />
      </div>

      <p className="font-bengali text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
        {copy.bn}
      </p>
    </section>
  );
}
