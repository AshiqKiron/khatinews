"use client";

import { useMemo } from "react";

import { FactualityDistributionPanel } from "@/components/profile/FactualityDistributionPanel";
import { computeFactualityDistribution, readReadingHistory } from "@/lib/reading-history";

type Props = {
  historyVersion?: number;
  includeArticleClicks: boolean;
  variant?: "panel" | "inline";
};

export function FactualityDistributionSection({
  historyVersion = 0,
  includeArticleClicks,
  variant = "panel",
}: Props) {
  const distribution = useMemo(() => {
    void historyVersion;
    return computeFactualityDistribution(readReadingHistory(), { includeArticleClicks });
  }, [historyVersion, includeArticleClicks]);

  return (
    <FactualityDistributionPanel
      distribution={distribution}
      articleClicksEnabled={includeArticleClicks}
      variant={variant}
    />
  );
}