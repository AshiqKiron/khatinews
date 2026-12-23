"use client";

import { useMemo, useState } from "react";

import { formatIntegerBn } from "@/lib/bn-numerals";
import {
  computeStoriesReadChart,
  demoStoriesReadChart,
  formatStoriesReadAxisLabel,
  readReadingHistory,
  type StoriesReadRange,
} from "@/lib/reading-history";

type Props = {
  demo: boolean;
  /** Bump when local reading history changes. */
  historyVersion?: number;
};

const RANGES: { id: StoriesReadRange; label: string }[] = [
  { id: "day", label: "দিন" },
  { id: "week", label: "সপ্তাহ" },
  { id: "month", label: "মাস" },
];

function axisLabelIndices(length: number, maxLabels = 6): number[] {
  if (length <= 0) return [];
  if (length <= maxLabels) {
    return Array.from({ length }, (_, i) => i);
  }
  const indices: number[] = [];
  for (let i = 0; i < maxLabels; i += 1) {
    indices.push(Math.round((i / (maxLabels - 1)) * (length - 1)));
  }
  return [...new Set(indices)].sort((a, b) => a - b);
}

function compareCopyBn(pct: number): string {
  const abs = formatIntegerBn(Math.abs(pct));
  if (pct > 0) {
    return `গত সপ্তাহের তুলনায় ${abs}% বেশি খবর পড়েছেন।`;
  }
  if (pct < 0) {
    return `গত সপ্তাহের তুলনায় ${abs}% কম খবর পড়েছেন।`;
  }
  return "গত সপ্তাহের তুলনায় পড়া খবরের সংখ্যা একই।";
}

function StoriesIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    </svg>
  );
}

export function StoriesReadChart({ demo, historyVersion = 0 }: Props) {
  const [range, setRange] = useState<StoriesReadRange>("day");

  const chart = useMemo(() => {
    void historyVersion;
    if (demo) return demoStoriesReadChart(range);
    return computeStoriesReadChart(readReadingHistory(), range);
  }, [demo, range, historyVersion]);

  const maxCount = useMemo(
    () => Math.max(1, ...chart.buckets.map((bucket) => bucket.count)),
    [chart.buckets],
  );

  const labelIndices = useMemo(() => axisLabelIndices(chart.buckets.length), [chart.buckets.length]);
  const compareBn = compareCopyBn(chart.weekOverWeekPct);

  return (
    <section className="profile-panel" aria-label="সময় অনুযায়ী পড়া খবর">
      <div className="profile-panel__header flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <StoriesIcon className="h-5 w-5 text-zinc-800 dark:text-zinc-100" />
          <h2 className="font-bengali text-base font-semibold text-zinc-900 dark:text-zinc-50">খবর পড়েছেন</h2>
        </div>
        <div
          className="inline-flex overflow-hidden rounded-md border border-zinc-300 text-xs font-medium dark:border-zinc-600"
          role="group"
          aria-label="চার্টের সময়সীমা"
        >
          {RANGES.map((item) => {
            const selected = range === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`font-bengali min-w-[3.5rem] whitespace-nowrap px-3 py-1.5 transition ${
                  selected
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "bg-white text-zinc-700 hover:bg-zinc-100 dark:bg-ink-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
                } ${item.id !== "month" ? "border-r border-zinc-300 dark:border-zinc-600" : ""}`}
                aria-pressed={selected}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pb-4 pt-5">
        <div className="relative h-40">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex h-[calc(100%-1.25rem)] flex-col justify-between"
            aria-hidden
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="border-t border-zinc-200 dark:border-zinc-800/80" />
            ))}
          </div>
          <div className="relative flex h-[calc(100%-1.25rem)] items-end gap-px">
            {chart.buckets.map((bucket) => (
              <div key={bucket.key} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                <div
                  className="profile-chart-bar"
                  style={{
                    height: bucket.count > 0 ? `${(bucket.count / maxCount) * 100}%` : "0%",
                    minHeight: bucket.count > 0 ? 2 : 0,
                  }}
                  title={`${formatStoriesReadAxisLabel(bucket.start, range)}: ${formatIntegerBn(bucket.count)}`}
                />
              </div>
            ))}
          </div>
          <div className="relative mt-2 h-5 border-t border-zinc-300 dark:border-zinc-200">
            {labelIndices.map((index) => {
              const bucket = chart.buckets[index];
              if (!bucket) return null;
              const leftPct = chart.buckets.length <= 1 ? 0 : (index / (chart.buckets.length - 1)) * 100;
              return (
                <span
                  key={bucket.key}
                  className="absolute top-1.5 -translate-x-1/2 whitespace-nowrap text-[10px] tabular-nums text-zinc-600 dark:text-zinc-400 sm:text-[11px]"
                  style={{ left: `${leftPct}%` }}
                >
                  {formatStoriesReadAxisLabel(bucket.start, range)}
                </span>
              );
            })}
          </div>
        </div>

        <p className="mt-4 font-bengali text-sm text-zinc-600 dark:text-zinc-400">{compareBn}</p>
      </div>
    </section>
  );
}
