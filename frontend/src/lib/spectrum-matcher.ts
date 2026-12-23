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
};

export const SPECTRUM_TAGS = rawTags as SpectrumTagsConfig;

const HEADLINE_WEIGHT = 2;
const CONTEXT_WINDOW = 48;

export const STANCE_FAVOURABLE: Perspective = "establishment";
export const STANCE_CRITICAL: Perspective = "opposition";
export const STANCE_NO_LEAN: Perspective = "neutral";

export type ReportingFlag = "unverified_claim" | "sensational_headline" | "unnamed_source";
export type ReportingTone = ReportingFlag | "no_flags";

function phraseToPattern(phrase: string, english: boolean): string {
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
  return english ? `\\b${body}\\b` : body;
}

function compilePhrases(phrases: string[] | undefined, english: boolean): RegExp | null {
  const unique = [...new Set((phrases ?? []).map((p) => p.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (unique.length === 0) return null;
  const joined = unique.map((p) => phraseToPattern(p, english)).join("|");
  return new RegExp(joined, "giu");
}

function adminPhrases(): {
  favEn: string[];
  critEn: string[];
  favBn: string[];
  critBn: string[];
} {
  const enNames = SPECTRUM_TAGS.current_administration.en.filter(Boolean);
  const bnNames = SPECTRUM_TAGS.current_administration.bn.filter(Boolean);
  return {
    favEn: enNames.flatMap((name) => [`praise(s) ${name}`, `praise(s) the ${name}`]),
    critEn: enNames.flatMap((name) => [`criticize(s) ${name}`, `criticize(s) the ${name}`]),
    favBn: bnNames.map((name) => `${name}ের প্রশংসা`),
    critBn: bnNames.map((name) => `${name}ের সমালোচনা`),
  };
}

const admin = adminPhrases();
const fav = SPECTRUM_TAGS.political_stance.favourable_to_government;
const crit = SPECTRUM_TAGS.political_stance.critical_of_government;
const guard = SPECTRUM_TAGS.matcher_guardrails;
const flags = SPECTRUM_TAGS.reporting_flags;
const overlay = SPECTRUM_TAGS.source_overlay.international_outlet;

const FAVOURABLE_EN = compilePhrases([...(fav.en ?? []), ...admin.favEn], true);
const FAVOURABLE_BN = compilePhrases([...(fav.bn ?? []), ...admin.favBn], false);
const CRITICAL_EN = compilePhrases([...(crit.en ?? []), ...admin.critEn], true);
const CRITICAL_BN = compilePhrases([...(crit.bn ?? []), ...admin.critBn], false);

const SKIP_NEARBY_BN = guard.skip_if_nearby_bn.length
  ? new RegExp(guard.skip_if_nearby_bn.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "u")
  : null;
const SKIP_NEARBY_EN = compilePhrases(guard.skip_if_nearby_en, true);
const NEGATION_EN = guard.negation_en.length
  ? new RegExp(`\\b(?:${guard.negation_en.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "iu")
  : null;
const NEGATION_BN = guard.negation_bn.length
  ? new RegExp(guard.negation_bn.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "u")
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

function guardedCount(pattern: RegExp | null, text: string, guard: boolean): number {
  return matchCount(pattern, text).filter((hit) => !(guard && shouldSkip(text, hit.start, hit.end)))
    .length;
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
  return guardedCount(UNVERIFIED_EN, text, false) + guardedCount(UNVERIFIED_BN, text, false) > 0;
}

export function isSensationalHeadlineText(text: string): boolean {
  if (SENSATIONAL_PUNCT.test(text)) return true;
  return guardedCount(SENSATIONAL_EN, text, false) + guardedCount(SENSATIONAL_BN, text, false) > 0;
}

export function isUnnamedSourceText(text: string): boolean {
  let haystack = text;
  for (const exclude of UNNAMED_EXCLUDE) {
    haystack = haystack.replace(exclude, " ");
  }
  return guardedCount(UNNAMED_EN, haystack, false) + guardedCount(UNNAMED_BN, haystack, false) > 0;
}
