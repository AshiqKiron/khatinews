"use client";

import { useMemo } from "react";

import { ProfileOwnershipPanel } from "@/components/profile/ProfileOwnershipPanel";
import {
  computeMediaOwnershipBreakdown,
  demoMediaOwnershipBreakdown,
  readReadingHistory,
} from "@/lib/reading-history";

type Props = {
  demo: boolean;
  historyVersion?: number;
  includeArticleClicks: boolean;
};

export function NewsOwnershipBreakdown({ demo, historyVersion = 0, includeArticleClicks }: Props) {
  const breakdown = useMemo(() => {
    void historyVersion;
    if (demo) return demoMediaOwnershipBreakdown();
    return computeMediaOwnershipBreakdown(readReadingHistory(), { includeArticleClicks });
  }, [demo, historyVersion, includeArticleClicks]);

  return (
    <ProfileOwnershipPanel
      breakdown={breakdown}
      articleClicksEnabled={includeArticleClicks}
      variant="panel"
    />
  );
}