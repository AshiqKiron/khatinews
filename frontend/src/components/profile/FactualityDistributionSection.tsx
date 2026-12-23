"use client";

import { useEffect, useMemo, useState } from "react";

import { FactualityDistributionPanel } from "@/components/profile/FactualityDistributionPanel";
import { computeFactualityDistribution, readReadingHistory } from "@/lib/reading-history";

type Props = {
  historyVersion?: number;
  includeArticleClicks: boolean;
  variant?: "panel" | "inline";
};

const EMPTY_HISTORY = { storyReads: [], articleClicks: [] };

export function FactualityDistributionSection({
  historyVersion = 0,
  includeArticleClicks,
  variant = "panel",
}: Props) {
  const [historyReady, setHistoryReady] = useState(false);

  useEffect(() => {
    setHistoryReady(true);
  }, []);

  const distribution = useMemo(() => {
    void historyVersion;
    const history = historyReady ? readReadingHistory() : EMPTY_HISTORY;
    return computeFactualityDistribution(history, { includeArticleClicks });
  }, [historyReady, historyVersion, includeArticleClicks]);

  return (
    <FactualityDistributionPanel
      distribution={distribution}
      articleClicksEnabled={includeArticleClicks}
      variant={variant}
    />
  );
}