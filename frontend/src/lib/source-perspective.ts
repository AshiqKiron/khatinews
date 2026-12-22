import { BD_SOURCES, type NewsSource } from "@/lib/demo-data";
import { type Perspective } from "@/lib/perspectives";
import type { SourceBias } from "@/lib/api";

/** Outlets treated as international coverage origin, not a political lean for the paper. */
const INTERNATIONAL_SOURCE_NAMES = new Set([
  "BBC Bangla",
  "DW Bangla",
  "Al Jazeera Bangla",
  "Voice of America Bangla",
  "Sangbad Pratidin",
]);

const SOURCE_BY_ID = new Map(BD_SOURCES.map((s) => [s.id, s]));

export type SourcePerspectiveLookup = {
  bySourceId: Map<string, Perspective>;
  bySourceName: Map<string, Perspective>;
};

export function perspectiveForKnownSource(source: NewsSource): Perspective {
  return source.perspective;
}

/** Keep in lockstep with `infer_government_perspective` in article_enrichment.py. */
const HEADLINE_WEIGHT = 2;

const FOR_GOVERNMENT_RE =
  /সরকারের\s*সাফল্য|সরকার(?:ের)?\s*(?:প্রশংসা|সফল)|প্রধান\s*উপদেষ্টার?\s*প্রশংসা|অন্তর্বর্তী(?:কালীন)?\s*সরকারের?\s*(?:সাফল্য|প্রশংসা)|সুষ্ঠু\s*ভোটের\s*(?:প্রস্তুতি|স্বার্থে)|জনকল্যাণমুখী|\bgovernment\s+(?:success|succeeds|achieves|defends)\b|\bhails?\s+(?:the\s+)?(?:interim\s+)?(?:government|chief\s+adviser)\b|\bpraises?\s+(?:the\s+)?(?:government|chief\s+adviser|yunus)\b|\bfair\s+(?:poll|election|vote)\b|\byunus\s+vows\b/giu;

const AGAINST_GOVERNMENT_RE =
  /সরকারের\s*(?:বিরুদ্ধে|ব্যর্থতা|সমালোচনা|দুর্নীতি)|সরকার\s*(?:ব্যর্থ|পিছিয়ে)|তারিখ\s*পেছানোর\s*(?:প্রতিবাদ|চেষ্টা)|ভোট\s*আটকে|পদত্যাগের\s*দাবি|প্রধান\s*উপদেষ্টার?\s*সমালোচনা|অন্তর্বর্তী(?:কালীন)?\s*সরকারের?\s*(?:সমালোচনা|বিরুদ্ধে|ব্যর্থতা)|\bagainst\s+the\s+(?:interim\s+)?government\b|\bgovernment\s+(?:fails?|failed|failure|blamed|accused)\b|\bprotests?\s+against\b|\bdelay(?:s|ing|ed)?\s+(?:the\s+)?(?:election|vote|poll)\b|\bdemands?\s+(?:\w+\s+){0,3}resign|\bunder\s+fire\b|\bcriticizes?\s+(?:the\s+)?(?:government|chief\s+adviser|yunus)\b/giu;

function leanHitScore(pattern: RegExp, title: string, excerpt: string): number {
  const headlineHits = title.match(pattern)?.length ?? 0;
  pattern.lastIndex = 0;
  const excerptHits = excerpt ? (excerpt.match(pattern)?.length ?? 0) : 0;
  pattern.lastIndex = 0;
  return HEADLINE_WEIGHT * headlineHits + excerptHits;
}

/** For / against / neutral from this article's headline and excerpt — not the outlet's brand. */
export function inferGovernmentPerspective(
  title: string,
  excerpt?: string | null,
): Perspective {
  const body = excerpt ?? "";
  const forScore = leanHitScore(FOR_GOVERNMENT_RE, title, body);
  const againstScore = leanHitScore(AGAINST_GOVERNMENT_RE, title, body);
  if (forScore > againstScore) return "establishment";
  if (againstScore > forScore) return "opposition";
  return "neutral";
}

export function isInternationalSourceName(sourceName: string | null | undefined): boolean {
  return Boolean(sourceName && INTERNATIONAL_SOURCE_NAMES.has(sourceName));
}

/**
 * Origin only: international desks vs unknown/domestic.
 * Do not use this to paint a newspaper as for or against government.
 */
export function perspectiveFromNameAndBias(
  sourceName: string | null | undefined,
  _biasScore?: number | null,
): Perspective {
  if (isInternationalSourceName(sourceName)) return "international";
  return "neutral";
}

export function buildSourcePerspectiveLookup(sources: SourceBias[]): SourcePerspectiveLookup {
  const bySourceId = new Map<string, Perspective>();
  const bySourceName = new Map<string, Perspective>();
  for (const row of sources) {
    const perspective = perspectiveFromNameAndBias(row.name);
    bySourceId.set(String(row.source_id), perspective);
    bySourceName.set(row.name, perspective);
  }
  return { bySourceId, bySourceName };
}

export function resolveSourceById(sourceId: string): NewsSource | undefined {
  return SOURCE_BY_ID.get(sourceId);
}

export type ArticlePerspectiveOverrides = {
  perspective?: Perspective;
  sourceName?: string;
  headline?: string;
  excerpt?: string;
};

function internationalOrigin(
  sourceId: string,
  overrides?: ArticlePerspectiveOverrides,
  lookup?: SourcePerspectiveLookup,
): boolean {
  const known = resolveSourceById(sourceId);
  const name = overrides?.sourceName ?? known?.name;
  if (isInternationalSourceName(name)) return true;
  if (name && lookup?.bySourceName.get(name) === "international") return true;
  if (lookup?.bySourceId.get(sourceId) === "international") return true;
  return false;
}

export function resolveArticlePerspective(
  sourceId: string,
  overrides?: ArticlePerspectiveOverrides,
  lookup?: SourcePerspectiveLookup,
): Perspective {
  if (internationalOrigin(sourceId, overrides, lookup)) return "international";
  const inferred = inferGovernmentPerspective(overrides?.headline ?? "", overrides?.excerpt);
  if (inferred !== "neutral") return inferred;
  if (overrides?.perspective) return overrides.perspective;
  return "neutral";
}
