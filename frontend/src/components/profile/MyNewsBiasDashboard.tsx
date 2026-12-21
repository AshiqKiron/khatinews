"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { readTrackArticleClicksEnabled } from "@/lib/track-article-clicks-pref";

import { NewsOwnershipBreakdown } from "@/components/profile/NewsOwnershipBreakdown";
import { ProfilePoliticalBiasSection } from "@/components/profile/ProfilePoliticalBiasSection";
import { ProfileSavedNewsSection } from "@/components/profile/ProfileSavedNewsSection";
import { StoriesReadChart } from "@/components/profile/StoriesReadChart";
import { MostReadTopicsPeopleSection } from "@/components/profile/MostReadTopicsPeopleSection";
import { TopicInsightsSection } from "@/components/profile/TopicInsightsSection";
import { ProfileFollowSection } from "@/components/profile/ProfileFollowSection";
import { ProfileLocalSpectrumSection } from "@/components/profile/ProfileLocalSpectrumSection";
import { TrackArticleClicksSetting } from "@/components/profile/TrackArticleClicksSetting";
import {
  READING_HISTORY_CHANGED_EVENT,
  computeLocalSpectrumStats,
  computeMediaOwnershipBreakdown,
  computeMyNewsBiasStats,
  readReadingHistory,
} from "@/lib/reading-history";

type TabId = "mine" | "demo";

type Props = {
  displayName: string;
  isPro: boolean;
  proKnown: boolean;
};

export function MyNewsBiasDashboard({ displayName, isPro, proKnown }: Props) {
  const [tab, setTab] = useState<TabId>("mine");
  const [trackArticles, setTrackArticles] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);

  useEffect(() => {
    setTrackArticles(readTrackArticleClicksEnabled());
  }, []);

  const bumpHistory = useCallback(() => {
    setTrackArticles(readTrackArticleClicksEnabled());
    setHistoryVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (tab === "demo") return;
    const onHistoryChange = () => bumpHistory();
    window.addEventListener(READING_HISTORY_CHANGED_EVENT, onHistoryChange);
    window.addEventListener("focus", onHistoryChange);
    return () => {
      window.removeEventListener(READING_HISTORY_CHANGED_EVENT, onHistoryChange);
      window.removeEventListener("focus", onHistoryChange);
    };
  }, [tab, bumpHistory]);

  const liveStats = useMemo(() => {
    void historyVersion;
    return computeMyNewsBiasStats(readReadingHistory(), {
      includeArticleClicks: isPro && trackArticles,
    });
  }, [historyVersion, isPro, trackArticles]);

  const liveLocalSpectrum = useMemo(() => {
    void historyVersion;
    return computeLocalSpectrumStats(readReadingHistory(), {
      includeArticleCount: isPro && trackArticles,
    });
  }, [historyVersion, isPro, trackArticles]);

  const liveOwnershipBreakdown = useMemo(() => {
    void historyVersion;
    return computeMediaOwnershipBreakdown(readReadingHistory(), {
      includeArticleClicks: isPro && trackArticles,
    });
  }, [historyVersion, isPro, trackArticles]);

  const showProCharts = isPro || tab === "demo";
  const showArticleClicks = tab === "demo" || (isPro && trackArticles);
  const showMineArticleCount = isPro && trackArticles;

  const refreshStats = useCallback(
    (articleTracking: boolean) => {
      setTrackArticles(articleTracking);
      bumpHistory();
    },
    [bumpHistory],
  );

  return (
    <div className="space-y-8 pb-4">
      <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-zinc-800">
        {(
          [
            { id: "mine" as const, labelBn: "আমার নিউজ বায়াস" },
            { id: "demo" as const, labelBn: "ডেমো ডেটা" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`border-b-2 pb-3 text-sm font-medium transition ${
              tab === item.id
                ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-50"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
            }`}
          >
            <span className="font-bengali">{item.labelBn}</span>
          </button>
        ))}
      </div>

      {tab === "demo" ? (
        <header className="space-y-1">
          <h1 className="font-display text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
            {displayName}
          </h1>
          <p className="font-bengali text-sm text-zinc-500">ডেমো ডেটা — আপনার ডিভাইসের ইতিহাস নয়।</p>
        </header>
      ) : null}

      {isPro ? <ProfileSavedNewsSection isPro={isPro} proKnown={proKnown} /> : null}

      {showProCharts ? (
        <div className="grid gap-8 2xl:grid-cols-2">
          <StoriesReadChart demo={tab === "demo"} historyVersion={historyVersion} />
          {tab === "demo" ? (
            <NewsOwnershipBreakdown
              demo
              historyVersion={historyVersion}
              includeArticleClicks={showArticleClicks}
            />
          ) : null}
          <MostReadTopicsPeopleSection
            demo={tab === "demo"}
            historyVersion={historyVersion}
            includeArticleClicks={showArticleClicks}
          />
          {isPro ? (
            <ProfileFollowSection demo={tab === "demo"} isPro={isPro} proKnown={proKnown} />
          ) : null}
        </div>
      ) : null}

      {isPro && tab === "mine" ? (
        <section className="space-y-3" aria-labelledby="my-preferences-heading">
          <h2
            id="my-preferences-heading"
            className="text-xs font-semibold uppercase tracking-widest text-zinc-500"
          >
            আমার পছন্দ
          </h2>
          <TrackArticleClicksSetting
            isPro={isPro}
            proKnown={proKnown}
            onChange={(enabled) => refreshStats(enabled)}
          />
        </section>
      ) : null}

      {tab === "mine" ? (
        <>
          <ProfileLocalSpectrumSection
            displayName={displayName}
            stats={liveLocalSpectrum}
            showArticleCount={showMineArticleCount}
            ownershipBreakdown={liveOwnershipBreakdown}
            articleClicksEnabled={isPro && trackArticles}
            historyVersion={historyVersion}
          />
          <TopicInsightsSection historyVersion={historyVersion} />
          <ProfilePoliticalBiasSection
            stats={liveStats}
            historyVersion={historyVersion}
            trackArticles={isPro && trackArticles}
          />
        </>
      ) : null}
    </div>
  );
}
