import { type Story, type StoryArticle } from "@/lib/demo-data";
import { SPECTRUM_TAGS } from "@/lib/spectrum-matcher";
import {
  isSensationalHeadlineText,
  isUnnamedSourceText,
  isUnverifiedClaimText,
  type ReportingFlag,
  type ReportingTone,
} from "@/lib/spectrum-matcher";

export type { ReportingFlag, ReportingTone };

/** How a non-political story is tagged. Multi-badge flags; bar uses one primary. */
export const REPORTING_TONE_ORDER: ReportingTone[] = [
  "unverified_claim",
  "unnamed_source",
  "sensational_headline",
  "no_flags",
];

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

export const REPORTING_TONE_META: Record<ReportingTone, ReportingToneCopy> = {
  unverified_claim: {
    labelEn: FLAG_META.unverified_claim.label_en,
    labelBn: FLAG_META.unverified_claim.label_bn,
    shortLabelEn: "Unverified",
    shortLabelBn: "অযাচাইকৃত",
    color: "#E67A22",
  },
  unnamed_source: {
    labelEn: FLAG_META.unnamed_source.label_en,
    labelBn: FLAG_META.unnamed_source.label_bn,
    shortLabelEn: "Unnamed",
    shortLabelBn: "নামহীন সূত্র",
    color: "#D4A017",
  },
  sensational_headline: {
    labelEn: FLAG_META.sensational_headline.label_en,
    labelBn: FLAG_META.sensational_headline.label_bn,
    shortLabelEn: "Sensational",
    shortLabelBn: "চটকদার",
    color: "#8B5CF6",
  },
  no_flags: {
    labelEn: FLAG_META.no_flags.label_en,
    labelBn: FLAG_META.no_flags.label_bn || "ফ্ল্যাগ নেই",
    shortLabelEn: "No flags",
    shortLabelBn: "ফ্ল্যাগ নেই",
    color: "#787880",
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

/** Primary tag for the coverage bar (exclusive so segments sum to 100%). */
export function reportingToneForArticle(
  article: Pick<StoryArticle, "headline" | "excerpt" | "sourceId" | "sourceName" | "isRumor">,
): ReportingTone {
  const flags = reportingFlagsForArticle(article);
  if (flags.includes("unverified_claim")) return "unverified_claim";
  if (flags.includes("sensational_headline")) return "sensational_headline";
  if (flags.includes("unnamed_source")) return "unnamed_source";
  return "no_flags";
}

export function reportingCounts(
  story: Pick<Story, "articles">,
): Record<ReportingTone, number> {
  const counts: Record<ReportingTone, number> = {
    unverified_claim: 0,
    unnamed_source: 0,
    sensational_headline: 0,
    no_flags: 0,
  };
  for (const article of story.articles) {
    counts[reportingToneForArticle(article)] += 1;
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
  "unnamed_source",
  "sensational_headline",
  "unverified_claim",
];

export function reportingStats(story: Pick<Story, "articles">): ReportingStats | null {
  if (story.articles.length === 0) return null;
  const counts = reportingCounts(story);
  const total = story.articles.length;
  let best = 0;
  for (const tone of REPORTING_TONE_ORDER) {
    if (counts[tone] > best) best = counts[tone];
  }
  const dominantTone =
    DOMINANT_TIE_BREAK.find((tone) => counts[tone] === best) ?? "unnamed_source";
  return {
    total,
    counts,
    dominantTone,
    dominantPercent: total > 0 ? Math.round((best / total) * 100) : 0,
  };
}
