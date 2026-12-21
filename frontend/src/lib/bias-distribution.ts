import { getSourceById, type Story, type StoryArticle } from "@/lib/demo-data";
import {
  coverageLeanBuckets,
  dominantLeanBucket,
  type CoverageLeanBuckets,
} from "@/lib/coverage";
import {
  REPORTING_TONE_ORDER,
  reportingToneForArticle,
  type ReportingTone,
} from "@/lib/reporting-spectrum";
import { coverageSpectrumModeForStory } from "@/lib/story-topics";
import { formatCoveragePercent } from "@/lib/story-coverage-segments";

export const BIAS_SPECTRUM_COLUMN_COUNT = 7;

export type BiasDistributionOutlet = {
  key: string;
  label: string;
};

export type GovernmentBiasDistribution = {
  mode: "government";
  lean: CoverageLeanBuckets;
  leanPercents: CoverageLeanBuckets;
  dominantLineEn: string;
  dominantLineBn: string;
  columns: BiasDistributionOutlet[][];
  untracked: BiasDistributionOutlet[];
};

export type ReportingBiasDistribution = {
  mode: "reporting";
  toneCounts: Record<ReportingTone, number>;
  tonePercents: Record<ReportingTone, number>;
  dominantTone: ReportingTone;
  dominantLineEn: string;
  dominantLineBn: string;
  columns: Record<ReportingTone, BiasDistributionOutlet[]>;
  untracked: BiasDistributionOutlet[];
};

export type BiasDistribution = GovernmentBiasDistribution | ReportingBiasDistribution;

function outletKey(article: StoryArticle): string {
  const name = article.sourceName?.trim() || getSourceById(article.sourceId)?.name || article.sourceId;
  return name.toLowerCase();
}

function outletLabel(article: StoryArticle): string {
  return article.sourceName?.trim() || getSourceById(article.sourceId)?.name || article.sourceId;
}

function resolveBiasScore(article: StoryArticle): number | null {
  if (article.biasScore !== undefined && article.biasScore !== null) {
    return article.biasScore;
  }
  const seed = getSourceById(article.sourceId);
  if (seed) return seed.biasScore;
  const name = article.sourceName?.trim().toLowerCase();
  if (name) {
    const byName = getSourceById(article.sourceId);
    if (byName) return byName.biasScore;
  }
  return null;
}

/** Map −1…+1 outlet bias to one of seven spectrum columns (far left → far right). */
export function biasScoreToColumn(score: number): number {
  const clamped = Math.max(-1, Math.min(1, score));
  return Math.round(((clamped + 1) / 2) * (BIAS_SPECTRUM_COLUMN_COUNT - 1));
}

function uniqueOutlets(story: Story): StoryArticle[] {
  const seen = new Set<string>();
  const rows: StoryArticle[] = [];
  for (const article of story.articles) {
    const key = outletKey(article);
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(article);
  }
  return rows;
}

function leanPercents(lean: CoverageLeanBuckets): CoverageLeanBuckets {
  const total = lean.left + lean.center + lean.right;
  if (total === 0) return { left: 0, center: 0, right: 0 };
  return {
    left: Math.round((lean.left / total) * 100),
    center: Math.round((lean.center / total) * 100),
    right: Math.round((lean.right / total) * 100),
  };
}

const LEAN_LABEL_EN = { left: "Left", center: "Center", right: "Right" } as const;
const LEAN_LABEL_BN = { left: "বাম", center: "মধ্য", right: "ডান" } as const;

function governmentDistribution(story: Story): GovernmentBiasDistribution | null {
  const outlets = uniqueOutlets(story);
  if (outlets.length === 0) return null;

  const lean = coverageLeanBuckets(story);
  const percents = leanPercents(lean);
  const dominant = dominantLeanBucket(lean);

  const columns: BiasDistributionOutlet[][] = Array.from({ length: BIAS_SPECTRUM_COLUMN_COUNT }, () => []);
  const untracked: BiasDistributionOutlet[] = [];

  for (const article of outlets) {
    const score = resolveBiasScore(article);
    const outlet: BiasDistributionOutlet = { key: outletKey(article), label: outletLabel(article) };
    if (score === null) {
      untracked.push(outlet);
      continue;
    }
    columns[biasScoreToColumn(score)].push(outlet);
  }

  return {
    mode: "government",
    lean,
    leanPercents: percents,
    dominantLineEn: `${dominant.percent}% of the sources lean ${LEAN_LABEL_EN[dominant.bucket]}.`,
    dominantLineBn: `${dominant.percent}% উৎস ${LEAN_LABEL_BN[dominant.bucket]} দিকে ঝুঁকে।`,
    columns,
    untracked,
  };
}

function reportingDistribution(story: Story): ReportingBiasDistribution | null {
  const outlets = uniqueOutlets(story);
  if (outlets.length === 0) return null;

  const columns: Record<ReportingTone, BiasDistributionOutlet[]> = {
    clickbait: [],
    mixed: [],
    factual: [],
    rumor: [],
  };
  const toneCounts: Record<ReportingTone, number> = {
    clickbait: 0,
    mixed: 0,
    factual: 0,
    rumor: 0,
  };

  for (const article of outlets) {
    const tone = reportingToneForArticle(article);
    toneCounts[tone] += 1;
    columns[tone].push({ key: outletKey(article), label: outletLabel(article) });
  }

  const total = outlets.length;
  const tonePercents = Object.fromEntries(
    REPORTING_TONE_ORDER.map((tone) => [tone, Math.round((toneCounts[tone] / total) * 100)]),
  ) as Record<ReportingTone, number>;

  let dominantTone: ReportingTone = "mixed";
  let best = 0;
  for (const tone of REPORTING_TONE_ORDER) {
    if (toneCounts[tone] > best) {
      best = toneCounts[tone];
      dominantTone = tone;
    }
  }

  const pct = tonePercents[dominantTone];
  const { labelEn, labelBn } = await import meta - wrong