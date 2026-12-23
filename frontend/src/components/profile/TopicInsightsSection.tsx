"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { ProfileHorizontalBars } from "@/components/profile/ProfileHorizontalBars";
import { computeTopicReadingBreakdown, readReadingHistory } from "@/lib/reading-history";

type Props = {
  historyVersion?: number;
};

const EMPTY_HISTORY = { storyReads: [], articleClicks: [] };

function CompassIcon({ className }: { className?: string }) {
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
        d="M12 3v3m0 12v3M3 12h3m12 0h3m-2.05-7.05-2.12 2.12m-5.66 5.66-2.12 2.12m0-9.9 2.12 2.12m5.66 5.66 2.12 2.12M12 8a4 4 0 100 8 4 4 0 000-8z"
      />
    </svg>
  );
}

export function TopicInsightsSection({ historyVersion = 0 }: Props) {
  const [historyReady, setHistoryReady] = useState(false);

  useEffect(() => {
    setHistoryReady(true);
  }, []);

  const breakdown = useMemo(() => {
    void historyVersion;
    const history = historyReady ? readReadingHistory() : EMPTY_HISTORY;
    return computeTopicReadingBreakdown(history);
  }, [historyReady, historyVersion]);

  const rows = breakdown.rows.map((row) => ({
    key: row.topicId,
    label: row.labelBn,
    labelBn: row.labelBn,
    pct: row.pct,
    count: row.count,
    href: `/?topic=${row.topicId}`,
  }));

  const topTopic = breakdown.rows[0];

  return (
    <section className="profile-panel" aria-label="আপনার পছন্দের বিষয়">
      <div className="profile-panel__header flex items-center gap-2.5 px-4 py-3">
        <CompassIcon className="h-5 w-5 text-zinc-800 dark:text-zinc-100" />
        <div>
          <h2 className="font-bengali text-base font-semibold text-zinc-900 dark:text-zinc-50">
            আপনার পছন্দের বিষয় — আরও দেখুন
          </h2>
        </div>
      </div>
      <div className="px-4 py-5">
        <ProfileHorizontalBars
          rows={rows}
          emptyMessage="কোন বিষয়ে বেশি পড়ছেন তা দেখতে স্টোরি পেজ খুলুন।"
        />
        {topTopic ? (
          <p className="mt-4 font-bengali text-sm text-zinc-600 dark:text-zinc-400">
            সবচেয়ে বেশি পড়া বিষয় —{" "}
            <Link
              href={`/?topic=${topTopic.topicId}`}
              className="font-medium text-zinc-900 hover:text-accent dark:text-zinc-100"
            >
              {topTopic.labelBn}
            </Link>
            ; হোম ফিডে ফিল্টার করুন।
          </p>
        ) : null}
      </div>
    </section>
  );
}
