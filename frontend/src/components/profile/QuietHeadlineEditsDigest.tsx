"use client";

import { useMemo } from "react";

import {
  computeQuietHeadlineEditsDigest,
  readReadingHistory,
} from "@/lib/reading-history";
import { quietHeadlineEditCountBn } from "@/lib/quiet-headline-edits";

type Props = {
  isPro: boolean;
  proKnown: boolean;
  historyVersion?: number;
};

/** This-week quiet headline edits from stories opened on this device. */
export function QuietHeadlineEditsDigest({ isPro, proKnown, historyVersion = 0 }: Props) {
  const digest = useMemo(() => {
    void historyVersion;
    return computeQuietHeadlineEditsDigest(readReadingHistory());
  }, [historyVersion]);

  if (digest.deskCount === 0) return null;

  const showDetails = proKnown && isPro;
  const countBn = quietHeadlineEditCountBn(digest.deskCount);

  return (
    <section
      className="rounded-xl border border-rose-300/80 bg-rose-50 px-4 py-4 dark:border-rose-400/30 dark:bg-rose-500/10"
      aria-label="এই সপ্তাহে আপনার কভারেজ"
    >
      <p className="font-bengali text-sm font-semibold text-rose-800 dark:text-rose-200">
        এই সপ্তাহে আপনার কভারেজ
      </p>
      <p className="story-title-bn mt-1 text-xl leading-snug tracking-tight text-rose-950 dark:text-rose-50">
        {countBn}
      </p>

      {showDetails ? (
        <ul className="mt-3 space-y-3 border-t border-rose-200/90 pt-3 dark:border-rose-300/20">
          {digest.edits.map((edit) => (
            <li key={edit.key} className="text-sm leading-snug text-rose-950 dark:text-rose-50">
              <p className="font-medium">{edit.sourceName}</p>
              <p className="story-title-bn mt-1 text-rose-950 dark:text-rose-50">{edit.originalHeadline}</p>
              <p className="story-title-bn text-zinc-700 dark:text-zinc-300">{edit.currentHeadline}</p>
              {edit.clock ? (
                <p className="mt-1 font-bengali text-xs text-rose-800/80 dark:text-rose-100/70">
                  {edit.clock.bn}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
