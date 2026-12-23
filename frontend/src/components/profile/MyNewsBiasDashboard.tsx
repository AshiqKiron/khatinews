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
  ProfilePageSection,
  ProfileSectionNav,
  type ProfileNavItem,
} from "@/components/profile/ProfilePageSection";
import {
  READING_HISTORY_CHANGED_EVENT,
  computeLocalSpectrumStats,
  computeMediaOwnershipBreakdown,
  computeMyNewsBiasStats,
  readReadingHistory,
} from "@/lib/reading-history";
import { formatIntegerBn } from "@/lib/bn-numerals";
import { setSessionProAccess } from "@/lib/pro-session";

type Props = {
  displayName: string;
  isPro: boolean;
  proKnown: boolean;
};

export function MyNewsBiasDashboard({ displayName, isPro, proKnown }: Props) {
  const [historyVersion, setHistoryVersion] = useState(0);
  const [historyReady, setHistoryReady] = useState(false);

  useEffect(() => {
    setHistoryReady(true);
  }, []);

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
    if (!historyReady) {
      return computeMyNewsBiasStats({ storyReads: [], articleClicks: [] }, {
        includeArticleClicks: isPro,
      });
    }
    return computeMyNewsBiasStats(readReadingHistory(), {
      includeArticleClicks: isPro,
    });
  }, [historyReady, historyVersion, isPro]);

  const liveLocalSpectrum = useMemo(() => {
    void historyVersion;
    if (!historyReady) {
      return computeLocalSpectrumStats({ storyReads: [], articleClicks: [] }, {
        includeArticleCount: isPro,
      });
    }
    return computeLocalSpectrumStats(readReadingHistory(), {
      includeArticleCount: isPro,
    });
  }, [historyReady, historyVersion, isPro]);

  const liveOwnershipBreakdown = useMemo(() => {
    void historyVersion;
    if (!historyReady) {
      return computeMediaOwnershipBreakdown({ storyReads: [], articleClicks: [] }, {
        includeArticleClicks: isPro,
      });
    }
    return computeMediaOwnershipBreakdown(readReadingHistory(), {
      includeArticleClicks: isPro,
    });
  }, [historyReady, historyVersion, isPro]);

  const navItems = useMemo((): ProfileNavItem[] => {
    const items: ProfileNavItem[] = [
      { id: "score", labelBn: "স্কোর" },
      { id: "mix", labelBn: "মিশ্রণ" },
      { id: "reading", labelBn: "পড়া" },
      { id: "ownership", labelBn: "মালিকানা" },
      { id: "politics", labelBn: "রাজনীতি" },
    ];
    if (isPro) {
      items.push({ id: "following", labelBn: "ফলো" });
    }
    return items;
  }, [isPro]);

  return (
    <div className="space-y-12 pb-4">
      <div className="space-y-6">
        <header className="space-y-2">
          <p className="font-bengali text-[11px] font-semibold text-zinc-500">আমার সংবাদ বায়াস</p>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            {displayName}
          </h1>
          <p className="font-bengali text-sm tabular-nums text-zinc-600 dark:text-zinc-400">
            {formatIntegerBn(liveLocalSpectrum.storyCount)}টি খবর
            {isPro && liveLocalSpectrum.articleCount > 0 ? (
              <>
                <span aria-hidden> · </span>
                {formatIntegerBn(liveLocalSpectrum.articleCount)}টি আর্টিকেল
              </>
            ) : null}
          </p>
          <p className="font-bengali max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            এই ডিভাইসে আপনার পড়ার অভ্যাস — স্কোর, মিশ্রণ, তারপর রাজনীতি।
          </p>
        </header>
        <ProfileSectionNav items={navItems} />
      </div>

      <ProfilePageSection
        id="score"
        index={1}
        titleBn="আপনার স্কোর"
        blurbBn="যে খবর খুলেন তার আউটলেট, মালিক, দৃষ্টিভঙ্গি ও ফ্যাকচুয়ালিটি থেকে ০–১০০।"
      >
        <EchoChamberScoreCard isPro={isPro} proKnown={proKnown} historyVersion={historyVersion} />
        {historyReady ? (
          <QuietHeadlineEditsDigest isPro={isPro} proKnown={proKnown} historyVersion={historyVersion} />
        ) : null}
      </ProfilePageSection>

      <ProfilePageSection
        id="mix"
        index={2}
        titleBn="আপনার পড়ার মিশ্রণ"
        blurbBn="আপনার বাম–কেন্দ্র–ডান মিশ্রণ, এ সপ্তাহের প্রেস, আর ফ্যাকচুয়ালিটি।"
      >
        <ProfileLocalSpectrumSection
          stats={liveLocalSpectrum}
          ownershipBreakdown={liveOwnershipBreakdown}
          articleClicksEnabled={isPro}
          historyVersion={historyVersion}
          showOwnership={false}
        />
      </ProfilePageSection>

      <ProfilePageSection
        id="reading"
        index={3}
        titleBn="কী পড়েছেন"
        blurbBn="কতবার খবর খুলেছেন, কোন বিষয়, আর শিরোনামে কোন নাম।"
      >
        <div className="grid gap-8 2xl:grid-cols-2">
          <StoriesReadChart demo historyVersion={historyVersion} />
          <TopicInsightsSection historyVersion={historyVersion} />
          <MostReadTopicsPeopleSection
            demo
            historyVersion={historyVersion}
            includeArticleClicks={isPro}
          />
        </div>
      </ProfilePageSection>

      <ProfilePageSection
        id="ownership"
        index={4}
        titleBn="কে মালিক"
        blurbBn="আপনার পড়া পত্রিকার পেছনে কোন মিডিয়া গ্রুপ।"
      >
        <NewsOwnershipBreakdown
          demo
          historyVersion={historyVersion}
          includeArticleClicks={isPro}
        />
      </ProfilePageSection>

      <ProfilePageSection
        id="politics"
        index={5}
        titleBn="রাজনৈতিক বায়াস"
        blurbBn="শুধু রাজনৈতিক খবর — সরকারের প্রতি ইতিবাচক, সমালোচনামূলক ও স্পষ্ট ঝোঁক নেই।"
      >
        <ProfilePoliticalBiasSection
          stats={liveStats}
          historyVersion={historyVersion}
          trackArticles={isPro}
        />
      </ProfilePageSection>

      {isPro ? (
        <ProfilePageSection
          id="following"
          index={6}
          titleBn="সংরক্ষিত ও ফলো"
          blurbBn="এই ডিভাইসে ফলো করা খবর, বিষয় ও ব্যক্তি।"
        >
          <ProfileSavedNewsSection isPro={isPro} proKnown={proKnown} />
          <div className="grid gap-8 2xl:grid-cols-2">
            <ProfileFollowSection demo isPro={isPro} proKnown={proKnown} />
          </div>
        </ProfilePageSection>
      ) : null}
    </div>
  );
}
