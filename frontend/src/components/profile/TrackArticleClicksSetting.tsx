"use client";

import { useState } from "react";

import { PaywallModal } from "@/components/PaywallModal";
import {
  readTrackArticleClicksEnabled,
  setTrackArticleClicksEnabled,
} from "@/lib/track-article-clicks-pref";

type Props = {
  isPro: boolean;
  proKnown: boolean;
  onChange?: (enabled: boolean) => void;
};

export function TrackArticleClicksSetting({ isPro, proKnown, onChange }: Props) {
  const [enabled, setEnabled] = useState(() => readTrackArticleClicksEnabled());
  const [paywallOpen, setPaywallOpen] = useState(false);

  function handleToggle(next: boolean) {
    if (!proKnown) return;
    if (!isPro) {
      setPaywallOpen(true);
      return;
    }
    setTrackArticleClicksEnabled(next);
    setEnabled(next);
    onChange?.(next);
  }

  return (
    <>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 dark:border-zinc-800 dark:bg-ink-900/40">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 rounded border-zinc-400 bg-white text-accent focus:ring-accent disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-600 dark:bg-ink-950"
          checked={isPro && enabled}
          disabled={!proKnown}
          onChange={(event) => handleToggle(event.target.checked)}
        />
        <span className="min-w-0">
          <span className="block font-bengali text-sm font-medium leading-snug text-zinc-900 dark:text-zinc-100">
            কোন আউটলেটের লিংকে ক্লিক করেছেন তা ট্র্যাক করে আমার নিউজ বায়াসে আর্টিকেল হিসাব
            দেখায়। শুধু এই ডিভাইসে সংরক্ষিত; khatinews Pro প্রয়োজন।
          </span>
          {!proKnown ? (
            <span className="mt-2 block font-bengali text-xs text-zinc-500">Pro অ্যাক্সেস যাচাই হচ্ছে…</span>
          ) : !isPro ? (
            <span className="mt-2 block font-bengali text-xs text-zinc-500">khatinews Pro ফিচার</span>
          ) : null}
        </span>
      </label>
      <PaywallModal
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        featureId="track_article_clicks"
      />
    </>
  );
}
