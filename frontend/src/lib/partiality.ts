import { coverageCounts, enrichArticles } from "@/lib/coverage";
import { type Story } from "@/lib/demo-data";
import {
  biasScoreToPerspective,
  PERSPECTIVE_META,
  spectrumCopy,
  type Perspective,
} from "@/lib/perspectives";

/** Perspective buckets we expect in a well-rounded cluster. */
export const COVERAGE_PERSPECTIVES: Perspective[] = (
  Object.keys(PERSPECTIVE_META) as Perspective[]
).sort((a, b) => PERSPECTIVE_META[a].order - PERSPECTIVE_META[b].order);

const MIN_ARTICLES_FOR_PARTIALITY = 2;

const PERSPECTIVE_LEAN_SCORE: Record<Perspective, number> = {
  opposition: -0.5,
  establishment: 0.5,
  neutral: 0,
  international: 0,
};

/** Mean lean of this cluster's articles — not the newspapers' stored bias scores. */
export function clusterBiasScore(story: Story): number {
  const articles = enrichArticles(story);
  if (articles.length === 0) return 0;
  const sum = articles.reduce(
    (total, article) => total + PERSPECTIVE_LEAN_SCORE[article.perspective],
    0,
  );
  return sum / articles.length;
}

function dominantPerspective(counts: Record<Perspective, number>): Perspective | null {
  let best: Perspective | null = null;
  let bestCount = 0;
  for (const perspective of COVERAGE_PERSPECTIVES) {
    const n = counts[perspective];
    if (n > bestCount) {
      bestCount = n;
      best = perspective;
    }
  }
  return bestCount > 0 ? best : null;
}

export type PartialityAnalysis = {
  missingPerspectives: Perspective[];
  clusterBiasScore: number;
  dominantPerspective: Perspective | null;
};

export function analyzePartiality(story: Story): PartialityAnalysis | null {
  if (story.articles.length < MIN_ARTICLES_FOR_PARTIALITY) return null;

  const counts = coverageCounts(story);
  const missingPerspectives = COVERAGE_PERSPECTIVES.filter((p) => counts[p] === 0);
  if (missingPerspectives.length === 0) return null;

  return {
    missingPerspectives,
    clusterBiasScore: clusterBiasScore(story),
    dominantPerspective: dominantPerspective(counts),
  };
}

function formatList(items: string[], conjunction: string): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0]!;
  if (items.length === 2) return `${items[0]} ${conjunction} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} ${conjunction} ${items[items.length - 1]}`;
}

export function partialityBannerCopy(
  analysis: PartialityAnalysis,
  mode: "government" = "government",
): {
  titleEn: string;
  titleBn: string;
  detailEn: string;
  detailBn: string;
} {
  const missingBn = formatList(
    analysis.missingPerspectives.map((p) => spectrumCopy(p, mode).labelBn),
    "ও",
  );
  const missingEn = formatList(
    analysis.missingPerspectives.map((p) => spectrumCopy(p, mode).labelEn),
    "and",
  );
  const leanCopy = spectrumCopy(biasScoreToPerspective(analysis.clusterBiasScore), mode);
  const dominantCopy = analysis.dominantPerspective
    ? spectrumCopy(analysis.dominantPerspective, mode)
    : null;

  const dominantBn = dominantCopy?.labelBn ?? leanCopy.labelBn;
  const dominantEn = dominantCopy?.labelEn ?? leanCopy.labelEn;

  return {
    titleEn: "Partial coverage",
    titleBn: "পক্ষপাতিত্ব সতর্কতা",
    detailBn: `এই খবরে সব ধরনের outlet নেই — ${missingBn} কোনো উৎস কভার করছে না। বেশিরভাগ রিপোর্ট ${dominantBn} দিক থেকে, তাই সমগ্র কভারেজ ${leanCopy.labelBn} দিকে ঝুঁকছে।`,
    detailEn: `Not every outlet type is covering this story — no ${missingEn} sources yet. Most reports come from ${dominantEn} outlets, so overall coverage leans ${leanCopy.labelEn.toLowerCase()}.`,
  };
}
