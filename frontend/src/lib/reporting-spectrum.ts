import { type Story, type StoryArticle } from "@/lib/demo-data";
import type { CoverageSpectrumMode } from "@/lib/perspectives";
import { SPECTRUM_TAGS } from "@/lib/spectrum-matcher";
import { coverageSpectrumModeForStory, topicIdForStory } from "@/lib/story-topics";
import {
  isSensationalHeadlineText,
  isUnnamedSourceText,
  isUnverifiedClaimText,
  type ReportingFlag,
  type ReportingTone,
} from "@/lib/spectrum-matcher";

export type { ReportingFlag, ReportingTone };

export type ReportingStoryContext = Pick<
  Story,
  "category" | "categoryBn" | "topicId" | "title" | "titleBn"
> & {
  articles?: Story["articles"];
};

/** Bar segment order (left → right): clickbait → unverified → factual → opinion. */
export const REPORTING_BAR_TONE_ORDER: ReportingTone[] = [
  "sensational_headline",
  "unverified_claim",
  "no_flags",
  "opinion",
];

/** Filters / comparison columns — same buckets as the bar (unnamed stays badge-only). */
export const REPORTING_TONE_ORDER: ReportingTone[] = [...REPORTING_BAR_TONE_ORDER];

export const REPORTING_FLAG_ORDER: ReportingFlag[] = [
  "unverified_claim",
  "unnamed_source",
  "sensational_headline",
];

export type ReportingToneCopy = {
  labelEn: string;
  labelBn: string;
  shortLabelEn: string;
  shortLabelBn: string;
  color: string;
};

const FLAG_META = SPECTRUM_TAGS.reporting_flags;

/** Story-level chip when non-political coverage has no reporting flags (scores, listings, forecasts). */
export const FACTUAL_COVERAGE_COPY = {
  labelEn: "Factual",
  labelBn: "তথ্যভিত্তিক",
  fill: "#D4D4D8",
  textColor: "#3F3F46",
} as const;

export const REPORTING_TONE_META: Record<ReportingTone, ReportingToneCopy> = {
  sensational_headline: {
    labelEn: "Clickbait",
    labelBn: FLAG_META.sensational_headline.label_bn,
    shortLabelEn: "Clickbait",
    shortLabelBn: "চটকদার",
    color: "#8B5CF6",
  },
  unverified_claim: {
    labelEn: "Unverified",
    labelBn: "যাচাই হয়নি",
    shortLabelEn: "Unverified",
    shortLabelBn: "যাচাই হয়নি",
    color: "#E67A22",
  },
  no_flags: {
    labelEn: FACTUAL_COVERAGE_COPY.labelEn,
    labelBn: FACTUAL_COVERAGE_COPY.labelBn,
    shortLabelEn: "Factual",
    shortLabelBn: "তথ্যভিত্তিক",
    color: "#787880",
  },
  opinion: {
    labelEn: "Opinion",
    labelBn: "মতামত",
    shortLabelEn: "Opinion",
    shortLabelBn: "মতামত",
    color: "#64748B",
  },
  unnamed_source: {
    labelEn: FLAG_META.unnamed_source.label_en,
    labelBn: FLAG_META.unnamed_source.label_bn,
    shortLabelEn: "Unnamed",
    shortLabelBn: "নামহীন সূত্র",
    color: "#D4A017",
  },
};

export function isRumorCoverageText(text: string): boolean {
  return isUnverifiedClaimText(text);
}

export function isClickbaitHeadline(text: string): boolean {
  return isSensationalHeadlineText(text);
}

export function reportingFlagsForArticle(
  article: Pick<StoryArticle, "headline" | "excerpt" | "sourceId" | "sourceName" | "isRumor">,
): ReportingFlag[] {
  const flags: ReportingFlag[] = [];
  const blob = `${article.headline}\n${article.excerpt ?? ""}`;
  if (article.isRumor || isUnverifiedClaimText(blob)) flags.push("unverified_claim");
  if (isUnnamedSourceText(blob)) flags.push("unnamed_source");
  if (isSensationalHeadlineText(article.headline)) flags.push("sensational_headline");
  return flags;
}

function isOpinionStory(story?: ReportingStoryContext): boolean {
  if (!story) return false;
  return topicIdForStory(story) === "opinion";
}

/**
 * Primary bar bucket (exclusive). Unverified beats clickbait when both match (typical rumor posts).
 * Unnamed sources stay badge-only and count as factual on the bar.
 */
export function reportingToneForArticle(
  article: Pick<StoryArticle, "headline" | "excerpt" | "sourceId" | "sourceName" | "isRumor">,
  story?: ReportingStoryContext,
): ReportingTone {
  const flags = reportingFlagsForArticle(article);
  if (flags.includes("unverified_claim")) return "unverified_claim";
  if (flags.includes("sensational_headline")) return "sensational_headline";
  if (isOpinionStory(story)) return "opinion";
  return "no_flags";
}

export function isFactualReportingArticles(
  articles: readonly Pick<
    StoryArticle,
    "headline" | "excerpt" | "sourceId" | "sourceName" | "isRumor"
  >[],
  spectrumMode: CoverageSpectrumMode,
  story?: ReportingStoryContext,
): boolean {
  if (spectrumMode !== "reporting" || articles.length === 0) return false;
  for (const article of articles) {
    if (reportingToneForArticle(article, story) !== "no_flags") return false;
  }
  return true;
}

/** Every source sits in the factual bar bucket (no clickbait / unverified / opinion mix). */
export function isFactualCoverageStory(
  story: ReportingStoryContext & Pick<Story, "articles">,
): boolean {
  return isFactualReportingArticles(
    story.articles,
    coverageSpectrumModeForStory(story),
    story,
  );
}

export function reportingCounts(
  story: ReportingStoryContext & Pick<Story, "articles">,
): Record<ReportingTone, number> {
  const counts: Record<ReportingTone, number> = {
    unverified_claim: 0,
    unnamed_source: 0,
    sensational_headline: 0,
    no_flags: 0,
    opinion: 0,
  };
  for (const article of story.articles) {
    counts[reportingToneForArticle(article, story)] += 1;
  }
  return counts;
}

export type ReportingStats = {
  total: number;
  counts: Record<ReportingTone, number>;
  dominantTone: ReportingTone;
  dominantPercent: number;
};

const DOMINANT_TIE_BREAK: ReportingTone[] = [
  "no_flags",
  "opinion",
  "sensational_headline",
  "unverified_claim",
];

export function reportingStats(
  story: ReportingStoryContext & Pick<Story, "articles">,
): ReportingStats | null {
  if (story.articles.length === 0) return null;
  const counts = reportingCounts(story);
  const total = story.articles.length;
  let best = 0;
  for (const tone of REPORTING_TONE_ORDER) {
    if (counts[tone] > best) best = counts[tone];
  }
  const dominantTone = DOMINANT_TIE_BREAK.find((tone) => counts[tone] === best) ?? "no_flags";
  return {
    total,
    counts,
    dominantTone,
    dominantPercent: total > 0 ? Math.round((best / total) * 100) : 0,
  };
}
