/**
 * Spectrum tag matcher. Keep in lockstep with `backend/app/services/spectrum_tags.py`
 * and `backend/app/data/spectrum_tags.json`.
 */

import rawTags from "@/lib/spectrum-tags.json";
import type { Perspective } from "@/lib/perspectives";

type PhraseBlock = {
  id?: string;
  label_en: string;
  label_bn: string;
  en?: string[];
  bn?: string[];
  rule?: string;
  punctuation_regex?: string;
  exclude_bn?: string[];
};

type TopicBlock = {
  category_en: string;
  category_bn: string;
  en?: string[];
  bn?: string[];
};

type SpectrumTagsConfig = {
  current_administration: { en: string[]; bn: string[] };
  matcher_guardrails: {
    skip_if_nearby_bn: string[];
    skip_if_nearby_en: string[];
    negation_en: string[];
    negation_bn: string[];
  };
  political_stance: {
    favourable_to_government: PhraseBlock;
    critical_of_government: PhraseBlock;
    no_clear_lean: PhraseBlock;
  };
  source_overlay: {
    international_outlet: {
      label_en: string;
      label_bn: string;
      outlets: string[];
    };
  };
  reporting_flags: {
    unverified_claim: PhraseBlock;
    sensational_headline: PhraseBlock;
    unnamed_source: PhraseBlock;
    no_flags: PhraseBlock;
  };
  topics: {
    match_order: string[];
  } & Record<string, TopicBlock | string[]>;
};

export const SPECTRUM_TAGS = rawTags as SpectrumTagsConfig;

const HEADLINE_WEIGHT = 2;
const CONTEXT_WINDOW = 48;
const QUOTED_SPAN =
  /["“«『「][^"“”«»『』「」]{0,80}["”»』」]|‘[^’]{0,80}’/gu;
const G_TOKEN = "{G}";
const EN_THEABLE = new Set(["government", "prime minister"]);
const BN_CHAR = "\\u0980-\\u09FF";
const BN_ENDINGS = [
  "ের",
  "কে",
  "তে",
  "েই",
  "গুলো",
  "গুলি",
  "দের",
  "রা",
  "টি",
  "টা",
  "য়",
  "ে",
  "ও",
  "ই",
  "র",
].sort((a, b) => b.length - a.length);
const BN_ENDINGS_GROUP = `(?:${BN_ENDINGS.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})?`;

function normalizeBangla(text: string): string {
  return text
    .replace(/\u09df/g, "\u09af\u09bc")
    .replace(/\u09dc/g, "\u09a1\u09bc")
    .replace(/\u09dd/g, "\u09a2\u09bc");
}

export const STANCE_FAVOURABLE: Perspective = "establishment";
export const STANCE_CRITICAL: Perspective = "opposition";
export const STANCE_NO_LEAN: Perspective = "neutral";

export type ReportingFlag = "unverified_claim" | "sensational_headline" | "unnamed_source";
export type ReportingTone = ReportingFlag | "no_flags" | "opinion";

function banglaTokenToPattern(token: string): string {
  const escaped = normalizeBangla(token).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return `(?<![${BN_CHAR}])${escaped}${BN_ENDINGS_GROUP}(?![${BN_CHAR}])`;
}

function phraseToPattern(phrase: string, english: boolean): string {
  if (!english) {
    const tokens = phrase.trim().split(/\s+/).filter(Boolean);
    return tokens.map(banglaTokenToPattern).join("\\s+");
  }
  const parts = phrase.trim().split(/(\(s\))/);
  const chunks: string[] = [];
  for (const part of parts) {
    if (part === "(s)") {
      chunks.push("s?");
      continue;
    }
    const escaped = part
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\\ /g, "\\s+")
      .replace(/ /g, "\\s+")
      .replace(/\\-/g, "-?")
      .replace(/-/g, "-?")
      .replace(/\\'/g, "'?")
      .replace(/'/g, "'?");
    chunks.push(escaped);
  }
  const body = chunks.join("");
  return `\\b${body}\\b`;
}

function compilePhrases(phrases: string[] | undefined, english: boolean): RegExp | null {
  const unique = [...new Set((phrases ?? []).map((p) => p.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (unique.length === 0) return null;
  const joined = unique.map((p) => phraseToPattern(p, english)).join("|");
  return new RegExp(joined, "giu");
}

function englishGovernmentNames(names: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const name of names.filter(Boolean)) {
    const variants = EN_THEABLE.has(name.toLowerCase()) ? [name, `the ${name}`] : [name];
    for (const variant of variants) {
      const key = variant.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(variant);
    }
  }
  return out;
}

function expandGovernmentPhrases(phrases: string[] | undefined, names: string[]): string[] {
  const out: string[] = [];
  for (const phrase of phrases ?? []) {
    const stripped = phrase.trim();
    if (!stripped) continue;
    if (!stripped.includes(G_TOKEN)) {
      out.push(stripped);
      continue;
    }
    for (const name of names) {
      out.push(stripped.replaceAll(G_TOKEN, name));
    }
  }
  return out;
}

const enNames = englishGovernmentNames(SPECTRUM_TAGS.current_administration.en);
const bnNames = SPECTRUM_TAGS.current_administration.bn.filter(Boolean);
const fav = SPECTRUM_TAGS.political_stance.favourable_to_government;
const crit = SPECTRUM_TAGS.political_stance.critical_of_government;
const guard = SPECTRUM_TAGS.matcher_guardrails;
const flags = SPECTRUM_TAGS.reporting_flags;
const overlay = SPECTRUM_TAGS.source_overlay.international_outlet;

const FAVOURABLE_EN = compilePhrases(expandGovernmentPhrases(fav.en, enNames), true);
const FAVOURABLE_BN = compilePhrases(expandGovernmentPhrases(fav.bn, bnNames), false);
const CRITICAL_EN = compilePhrases(expandGovernmentPhrases(crit.en, enNames), true);
const CRITICAL_BN = compilePhrases(expandGovernmentPhrases(crit.bn, bnNames), false);

const SKIP_NEARBY_BN = guard.skip_if_nearby_bn.length
  ? new RegExp(
      guard.skip_if_nearby_bn
        .map((p) => normalizeBangla(p).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|"),
      "u",
    )
  : null;
const SKIP_NEARBY_EN = compilePhrases(guard.skip_if_nearby_en, true);
const NEGATION_EN = guard.negation_en.length
  ? new RegExp(`\\b(?:${guard.negation_en.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "iu")
  : null;
const NEGATION_BN = guard.negation_bn.length
  ? new RegExp(guard.negation_bn.map(banglaTokenToPattern).join("|"), "u")
  : null;

const UNVERIFIED_EN = compilePhrases(flags.unverified_claim.en, true);
const UNVERIFIED_BN = compilePhrases(flags.unverified_claim.bn, false);
const SENSATIONAL_EN = compilePhrases(flags.sensational_headline.en, true);
const SENSATIONAL_BN = compilePhrases(flags.sensational_headline.bn, false);
const SENSATIONAL_PUNCT = new RegExp(flags.sensational_headline.punctuation_regex || "[!?]{2,}", "u");
const UNNAMED_EN = compilePhrases(flags.unnamed_source.en, true);
const UNNAMED_BN = compilePhrases(flags.unnamed_source.bn, false);
const UNNAMED_EXCLUDE = (flags.unnamed_source.exclude_bn ?? []).map(
  (p) => new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gu"),
);

export const INTERNATIONAL_SOURCE_NAMES = new Set(overlay.outlets);

const TOPIC_POLITICS = "politics";

type CompiledTopicItem = {
  id: string;
  en: RegExp | null;
  bn: RegExp | null;
};

const COMPILED_TOPICS: CompiledTopicItem[] = (SPECTRUM_TAGS.topics.match_order ?? []).flatMap(
  (topicId) => {
    const block = SPECTRUM_TAGS.topics[topicId];
    if (!block || typeof block === "string" || Array.isArray(block)) return [];
    return [
      {
        id: topicId,
        en: compilePhrases(block.en, true),
        bn: compilePhrases(block.bn, false),
      },
    ];
  },
);

function topicPhraseHits(pattern: RegExp | null, text: string): boolean {
  if (!pattern || !text.trim()) return false;
  return matchCount(pattern, normalizeBangla(text)).length > 0;
}

/** Backend `first_matching_topic_id` — word-boundary BN/EN phrases, not substring `includes`. */
export function firstMatchingTopicId(haystack: string): string | null {
  if (!haystack.trim()) return null;
  const hits: string[] = [];
  for (const item of COMPILED_TOPICS) {
    if (topicPhraseHits(item.en, haystack) || topicPhraseHits(item.bn, haystack)) {
      hits.push(item.id);
    }
  }
  if (hits.length === 0) return null;
  const desks = hits.filter((id) => id !== TOPIC_POLITICS);
  if (desks.length > 0) return desks[0]!;
  return hits[0]!;
}

export const INTERNATIONAL_OUTLET_COPY = {
  labelEn: overlay.label_en,
  labelBn: overlay.label_bn,
  shortLabelEn: "International",
  shortLabelBn: "আন্তর্জাতিক",
  color: "#5BA8A0",
} as const;

function matchCount(pattern: RegExp | null, text: string): { start: number; end: number }[] {
  if (!pattern || !text) return [];
  pattern.lastIndex = 0;
  const hits: { start: number; end: number }[] = [];
  let match = pattern.exec(text);
  while (match) {
    hits.push({ start: match.index, end: match.index + match[0].length });
    if (match[0].length === 0) {
      pattern.lastIndex += 1;
    }
    match = pattern.exec(text);
  }
  pattern.lastIndex = 0;
  return hits;
}

function shouldSkip(text: string, start: number, end: number): boolean {
  const lo = Math.max(0, start - CONTEXT_WINDOW);
  const hi = Math.min(text.length, end + CONTEXT_WINDOW);
  const nearby = text.slice(lo, hi);
  const before = text.slice(lo, start);
  if (SKIP_NEARBY_BN?.test(nearby)) {
    SKIP_NEARBY_BN.lastIndex = 0;
    return true;
  }
  if (SKIP_NEARBY_EN) {
    const nearbyHits = matchCount(SKIP_NEARBY_EN, nearby);
    if (nearbyHits.length > 0) return true;
  }
  if (NEGATION_EN?.test(before)) {
    NEGATION_EN.lastIndex = 0;
    return true;
  }
  if (NEGATION_BN?.test(before)) {
    NEGATION_BN.lastIndex = 0;
    return true;
  }
  return false;
}

function stripQuotedSpans(text: string): string {
  QUOTED_SPAN.lastIndex = 0;
  return text.replace(QUOTED_SPAN, " ");
}

function guardedCount(pattern: RegExp | null, text: string, guardHits: boolean): number {
  const haystack = normalizeBangla(text);
  return matchCount(pattern, haystack).filter(
    (hit) => !(guardHits && shouldSkip(haystack, hit.start, hit.end)),
  ).length;
}

function stanceScore(
  title: string,
  excerpt: string,
  en: RegExp | null,
  bn: RegExp | null,
): number {
  const headline =
    HEADLINE_WEIGHT * (guardedCount(en, title, true) + guardedCount(bn, title, true));
  if (!excerpt) return headline;
  return headline + guardedCount(en, excerpt, true) + guardedCount(bn, excerpt, true);
}

export function inferGovernmentPerspective(title: string, excerpt?: string | null): Perspective {
  const body = excerpt ?? "";
  const forScore = stanceScore(title, body, FAVOURABLE_EN, FAVOURABLE_BN);
  const againstScore = stanceScore(title, body, CRITICAL_EN, CRITICAL_BN);
  if (forScore > againstScore) return STANCE_FAVOURABLE;
  if (againstScore > forScore) return STANCE_CRITICAL;
  return STANCE_NO_LEAN;
}

export function isInternationalSourceName(sourceName: string | null | undefined): boolean {
  return Boolean(sourceName && INTERNATIONAL_SOURCE_NAMES.has(sourceName));
}

export function isUnverifiedClaimText(text: string): boolean {
  const haystack = stripQuotedSpans(text);
  return guardedCount(UNVERIFIED_EN, haystack, true) + guardedCount(UNVERIFIED_BN, haystack, true) > 0;
}

export function isSensationalHeadlineText(text: string): boolean {
  const haystack = stripQuotedSpans(text);
  if (SENSATIONAL_PUNCT.test(haystack)) return true;
  return (
    guardedCount(SENSATIONAL_EN, haystack, true) + guardedCount(SENSATIONAL_BN, haystack, true) > 0
  );
}

export function isUnnamedSourceText(text: string): boolean {
  let haystack = text;
  for (const exclude of UNNAMED_EXCLUDE) {
    haystack = haystack.replace(exclude, " ");
  }
  return guardedCount(UNNAMED_EN, haystack, false) + guardedCount(UNNAMED_BN, haystack, false) > 0;
}
