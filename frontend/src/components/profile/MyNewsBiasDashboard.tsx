"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { EchoChamberScoreCard } from "@/components/profile/EchoChamberScoreCard";
import { NewsOwnershipBreakdown } from "@/components/profile/NewsOwnershipBreakdown";
import { ProfilePoliticalBiasSection } from "@/components/profile/ProfilePoliticalBiasSection";
import { QuietHeadlineEditsDigest } from "@/components/profile/QuietHeadlineEditsDigest";
import { ProfileSavedNewsSection } from "@/components/profile/ProfileSavedNewsSection";
import { StoriesReadChart } from "@/components/profile/StoriesReadChart";
import { MostReadTopicsPeopleSection } from "@/components/profile/MostReadTopicsPeopleSection";
import { TopicInsightsSection } from "@/components/profile/TopicInsightsSection";
import { ProfileFollowSection } from "@/components/profile/ProfileFollowSection";
import { ProfileLocalSpectrumSection } from "@/components/profile/ProfileLocalSpectrumSection";
import {
  READING_HISTORY_CHANGED_EVENT,
  computeLocalSpectrumStats,
  computeMediaOwnershipBreakdown,
  computeMyNewsBiasStats,
  readReadingHistory,
} from "@/lib/reading-history";
import { setSessionProAccess } from "@/lib/pro-session";

type Props = {
  displayName: string;
  isPro: boolean;
  proKnown: boolean;
};

export function MyNewsBiasDashboard({ displayName, isPro, proKnown }: Props) {
  const [historyVersion, setHistoryVersion] = useState(0);

  useEffect(() => {
    if (proKnown && isPro) setSessionProAccess(true);
  }, [proKnown, isPro]);

  const bumpHistory = useCallback(() => {
    setHistoryVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    const onHistoryChange = () => bumpHistory();
    window.addEventListener(READING_HISTORY_CHANGED_EVENT, onHistoryChange);
    window.addEventListener("focus", onHistoryChange);
    return () => {
      window.removeEventListener(READING_HISTORY_CHANGED_EVENT, onHistoryChange);
      window.removeEventListener("focus", onHistoryChange);
    };
  }, [bumpHistory]);

  const liveStats = useMemo(() => {
    void historyVersion;
    return computeMyNewsBiasStats(readReadingHistory(), {
      includeArticleClicks: isPro,
    });
  }, [historyVersion, isPro]);

  const liveLocalSpectrum = useMemo(() => {
    void historyVersion;
    return computeLocalSpectrumStats(readReadingHistory(), {
      includeArticleCount: isPro,
    });
  }, [historyVersion, isPro]);

  const liveOwnershipBreakdown = useMemo(() => {
    void historyVersion;
    return computeMediaOwnershipBreakdown(readReadingHistory(), {
      includeArticleClicks: isPro,
    });
  }, [historyVersion, isPro]);

  return (
    <div className="space-y-8 pb-4">
      <EchoChamberScoreCard isPro={isPro} proKnown={proKnown} historyVersion={historyVersion} />
      <QuietHeadlineEditsDigest isPro={isPro} proKnown={proKnown} historyVersion={historyVersion} />
      {isPro ? <ProfileSavedNewsSection isPro={isPro} proKnown={proKnown} /> : null}

      <div className="grid gap-8 2xl:grid-cols-2">
        <StoriesReadChart demo historyVersion={historyVersion} />
        <NewsOwnershipBreakdown
          demo
          historyVersion={historyVersion}
          includeArticleClicks={isPro}
        />
        <MostReadTopicsPeopleSection
          demo
          historyVersion={historyVersion}
          includeArticleClicks={isPro}
        />
        {isPro ? (
          <ProfileFollowSection demo isPro={isPro} proKnown={proKnown} />
        ) : null}
      </div>

      <ProfileLocalSpectrumSection
        displayName={displayName}
        stats={liveLocalSpectrum}
        showArticleCount={isPro}
        ownershipBreakdown={liveOwnershipBreakdown}
        articleClicksEnabled={isPro}
        historyVersion={historyVersion}
        showOwnership={false}
      />
      <TopicInsightsSection historyVersion={historyVersion} />
      <ProfilePoliticalBiasSection
        stats={liveStats}
        historyVersion={historyVersion}
        trackArticles={isPro}
      />
    </div>
  );
}
