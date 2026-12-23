"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { formatIntegerBn } from "@/lib/bn-numerals";
import {
  computeBlindspotReadingInsight,
  readReadingHistory,
  type BlindspotReadingSide,
} from "@/lib/reading-history";

type Props = {
  historyVersion?: number;
};

const EMPTY_HISTORY = { storyReads: [], articleClicks: [] };

function sideLabelBn(side: BlindspotReadingSide): string {
  return side === "left" ? "সরকারের প্রতি সমালোচনামূলক" : "সরকারের প্রতি ইতিবাচক";
}

export function BlindspotReadingInsight({ historyVersion = 0 }: Props) {
  const [historyReady, setHistoryReady] = useState(false);

  useEffect(() => {
    setHistoryReady(true);
  }, []);

  const insight = useMemo(() => {
    void historyVersion;
    const history = historyReady ? readReadingHistory() : EMPTY_HISTORY;
    return computeBlindspotReadingInsight(history);
  }, [historyReady, historyVersion]);

  const total = insight.leftBlindspotReads + insight.rightBlindspotReads;

  if (!insight.dominantSide || total === 0) {
    return null;
  }

  const sideBn = sideLabelBn(insight.dominantSide);

  return (
    <p className="font-bengali text-sm text-zinc-600 dark:text-zinc-400">
      আপনি{" "}
      <span className="font-semibold tabular-nums text-[#c5a377]">
        {formatIntegerBn(insight.excessPct)}%
      </span>{" "}
      বেশি{" "}
      {sideBn} ব্লাইন্ডস্পট পড়েছেন —{" "}
      <Link href="/blindspot" className="text-zinc-500 underline-offset-2 hover:text-accent hover:underline">
        ব্লাইন্ডস্পট ফিড
      </Link>
    </p>
  );
}
