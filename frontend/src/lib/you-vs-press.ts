import { formatIntegerBn } from "@/lib/bn-numerals";
import { readTopStoriesCache } from "@/lib/client-story-cache";
import { coverageStats, storyPublishedIso } from "@/lib/coverage";
import { TAKEN_DOWN_PREVIEW_SLUG, type Story } from "@/lib/demo-data";
import { FIRST_HEADLINE_PREVIEW_SLUG } from "@/lib/first-headline";
import {
  perspectiveToSpectrumBucket,
  type LocalSpectrumStats,
  type SpectrumBucket,
} from "@/lib/reading-history";
import { WALKBACK_PREVIEW_SLUG } from "@/lib/walkback-line";

/** Pinned home demos are not this week's Bangladesh press mix. */
const PINNED_DEMO_SLUGS = new Set([
  TAKEN_DOWN_PREVIEW_SLUG,
  FIRST_HEADLINE_PREVIEW_SLUG,
  WALKBACK_PREVIEW_SLUG,
]);

const SPECTRUM_BUCKETS: SpectrumBucket[] = ["right", "left", "center"];

/** BD government-spectrum labels for the all-topic L/C/R buckets. */
export const BD_SPECTRUM_LABEL_EN: Record<SpectrumBucket, string> = {
  left: "critical-of-government",
  center: "no-clear-lean",
  right: "favourable-to-government",
};

export const BD_SPECTRUM_LABEL_BN: Record<SpectrumBucket, string> = {
  left: "সরকারের প্রতি সমালোচনামূলক",
  center: "স্পষ্ট ঝোঁক নেই",
  right: "সরকারের প্রতি ইতিবাচক",
};

export type YouVsPressInsight = {
  bucket: SpectrumBucket;
  youPct: number;
  pressPct: number;
  delta: number;
  pressStoryCount: number;
  youStoryCount: number;
  press: LocalSpectrumStats;
};

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function startOfLocalWeek(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const weekday = x.getDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  x.setDate(x.getDate() + mondayOffset);
  return x;
}

function isCountablePressStory(story: Story): boolean {
  if (PINNED_DEMO_SLUGS.has(story.slug)) return false;
  return story.articles.length > 0;
}

function emptySpectrum(): LocalSpectrumStats {
  return {
    storyCount: 0,
    articleCount: 0,
    leftPct: 0,
    centerPct: 0,
    rightPct: 0,
    leftStories: 0,
    centerStories: 0,
    rightStories: 0,
  };
}

function pctFor(stats: LocalSpectrumStats, bucket: SpectrumBucket): number {
  if (bucket === "left") return stats.leftPct;
  if (bucket === "right") return stats.rightPct;
  return stats.centerPct;
}

/** One pass over home clusters → same L/C/R buckets as `computeLocalSpectrumStats`. */
export function computePressSpectrumStats(
  stories: Story[],
  now: Date = new Date(),
): LocalSpectrumStats {
  const countable = stories.filter(isCountablePressStory);
  const weekStartMs = startOfLocalWeek(now).getTime();
  const thisWeek = countable.filter((story) => {
    const ms = Date.parse(storyPublishedIso(story));
    return Number.isFinite(ms) && ms >= weekStartMs;
  });
  const pool = thisWeek.length > 0 ? thisWeek : countable;

  const counts = { left: 0, center: 0, right: 0 };
  for (const story of pool) {
    const stats = coverageStats(story);
    if (!stats) continue;
    counts[perspectiveToSpectrumBucket(stats.dominantPerspective)] += 1;
  }
  const total = counts.left + counts.center + counts.right;
  if (total <= 0) return emptySpectrum();

  return {
    storyCount: total,
    articleCount: 0,
    leftPct: pct(counts.left, total),
    centerPct: pct(counts.center, total),
    rightPct: pct(counts.right, total),
    leftStories: counts.left,
    centerStories: counts.center,
    rightStories: counts.right,
  };
}

export function computePressSpectrumStatsFromCache(
  now: Date = new Date(),
): LocalSpectrumStats {
  const cached = readTopStoriesCache();
  return computePressSpectrumStats(cached?.stories ?? [], now);
}

/** Largest you-vs-press gap — the "I'm in a bubble" line. Prefers over-index, then the bigger share. */
export function pickYouVsPressBubble(
  you: LocalSpectrumStats,
  press: LocalSpectrumStats,
): YouVsPressInsight | null {
  if (you.storyCount <= 0 || press.storyCount <= 0) return null;

  let best: SpectrumBucket = "center";
  let bestScore = -1;
  for (const bucket of SPECTRUM_BUCKETS) {
    const youPct = pctFor(you, bucket);
    const pressPct = pctFor(press, bucket);
    if (youPct <= 0 && pressPct <= 0) continue;
    const overIndex = youPct - pressPct;
    const score =
      Math.abs(overIndex) * 1_000_000 + Math.max(overIndex, 0) * 1_000 + Math.max(youPct, pressPct);
    if (score > bestScore) {
      bestScore = score;
      best = bucket;
    }
  }

  const youPct = pctFor(you, best);
  const pressPct = pctFor(press, best);
  return {
    bucket: best,
    youPct,
    pressPct,
    delta: youPct - pressPct,
    pressStoryCount: press.storyCount,
    youStoryCount: you.storyCount,
    press,
  };
}

export function youVsPressCopy(insight: YouVsPressInsight): { en: string; bn: string } {
  const labelEn = BD_SPECTRUM_LABEL_EN[insight.bucket];
  const labelBn = BD_SPECTRUM_LABEL_BN[insight.bucket];
  if (Math.abs(insight.delta) < 8) {
    return {
      en: `Your mix tracked this week's press — ${insight.pressPct}% ${labelEn}.`,
      bn: `এ সপ্তাহের প্রেসের সাথে আপনার মিক্স মিলেছে — ${formatIntegerBn(insight.pressPct)}% ${labelBn}।`,
    };
  }
  return {
    en: `The press was ${insight.pressPct}% ${labelEn}. You were ${insight.youPct}%.`,
    bn: `এ সপ্তাহের প্রেস ছিল ${formatIntegerBn(insight.pressPct)}% ${labelBn}। আপনি ছিলেন ${formatIntegerBn(insight.youPct)}%।`,
  };
}
