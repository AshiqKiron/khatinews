import {
  GOVERNMENT_SPECTRUM_ORDER,
  spectrumCopy,
  type Perspective,
} from "@/lib/perspectives";
import {
  uniqueSourceNamesFromHistory,
  type ReadingHistory,
} from "@/lib/reading-history";
import { lookupMediaOwnership } from "@/lib/source-media-ownership";
import { resolveOutletFactualityTier } from "@/lib/source-factuality";
import { normalizePlainField } from "@/lib/text-input";
import { resolvePublicSiteOrigin } from "@/lib/story-share";

const INDEPENDENT_OWNER_KEY = "__independent__";
const MAX_OUTLETS_FOR_ZERO = 12;
const MAX_OWNERS_FOR_ZERO = 8;
const OWNER_LABEL_MAX = 80;

export type EchoChamberBand = "narrow" | "mixed" | "wide";

export type EchoChamberTopOwner = {
  key: string;
  label: string;
  url: string | null;
  count: number;
  pct: number;
};

export type EchoChamberScore = {
  /** Null until the reader has opened a story with outlets. */
  score: number | null;
  band: EchoChamberBand | null;
  uniqueOutlets: number;
  uniqueOwners: number;
  topOwner: EchoChamberTopOwner | null;
  presentPerspectives: Perspective[];
  skippedPerspectives: Perspective[];
  factualityMaxPct: number;
  components: {
    outlets: number;
    owners: number;
    perspectives: number;
    factuality: number;
  };
};

export type EchoChamberShareSnapshot = {
  score: number;
  band: EchoChamberBand;
  ownerLabel?: string;
  ownerPct?: number;
  skipped: Perspective[];
};

export const ECHO_CHAMBER_BAND_LABEL_EN: Record<EchoChamberBand, string> = {
  narrow: "Narrow",
  mixed: "Mixed",
  wide: "Wide",
};

export const ECHO_CHAMBER_BAND_LABEL_BN: Record<EchoChamberBand, string> = {
  narrow: "সংকীর্ণ",
  mixed: "মিশ্র",
  wide: "বিস্তৃত",
};

const SKIPPED_SIDE_EN: Record<Perspective, string> = {
  establishment: "favourable-to-government",
  opposition: "critical-of-government",
  neutral: "no-clear-lean",
  international: "international-outlet",
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function ownerGroup(sourceName: string): { key: string; label: string; url: string | null } {
  const ownership = lookupMediaOwnership(sourceName);
  if (!ownership) {
    return { key: INDEPENDENT_OWNER_KEY, label: "Independent / unknown", url: null };
  }
  if (ownership.parent) {
    return {
      key: ownership.parent.name,
      label: ownership.parent.name,
      url: ownership.parent.url,
    };
  }
  return {
    key: ownership.owner.name,
    label: ownership.owner.name,
    url: ownership.owner.url,
  };
}

export function echoChamberBandFromScore(score: number): EchoChamberBand {
  if (score >= 67) return "narrow";
  if (score >= 34) return "mixed";
  return "wide";
}

function outletNarrowness(uniqueOutlets: number): number {
  if (uniqueOutlets <= 0) return 100;
  return clamp(Math.round(100 * (1 - (uniqueOutlets - 1) / (MAX_OUTLETS_FOR_ZERO - 1))), 0, 100);
}

function ownerNarrowness(
  uniqueOutlets: number,
  uniqueOwners: number,
  topOwnerCount: number,
  topIsIndependent: boolean,
): number {
  if (uniqueOutlets <= 0) return 100;
  const countPart = clamp(
    Math.round(100 * (1 - (uniqueOwners - 1) / (MAX_OWNERS_FOR_ZERO - 1))),
    0,
    100,
  );
  const concentration = pct(topOwnerCount, uniqueOutlets);
  const concentrationPart = topIsIndependent ? Math.round(concentration * 0.35) : concentration;
  return Math.round((countPart + concentrationPart) / 2);
}

function perspectiveNarrowness(filledCount: number): number {
  if (filledCount <= 0) return 100;
  const missing = GOVERNMENT_SPECTRUM_ORDER.length - filledCount;
  return clamp(Math.round((missing / 3) * 100), 0, 100);
}

const EMPTY_SCORE: EchoChamberScore = {
  score: null,
  band: null,
  uniqueOutlets: 0,
  uniqueOwners: 0,
  topOwner: null,
  presentPerspectives: [],
  skippedPerspectives: [...GOVERNMENT_SPECTRUM_ORDER],
  factualityMaxPct: 0,
  components: { outlets: 100, owners: 100, perspectives: 100, factuality: 100 },
};

export function computeEchoChamberScore(
  history: ReadingHistory,
  options?: { includeArticleClicks?: boolean },
): EchoChamberScore {
  const sourceNames = uniqueSourceNamesFromHistory(history, options);
  const uniqueOutlets = sourceNames.length;
  if (uniqueOutlets === 0) return EMPTY_SCORE;

  const ownerCounts = new Map<string, { label: string; url: string | null; count: number }>();
  const present = new Set<Perspective>();
  const factualityCounts = new Map<string, number>();
  const includeClicks = options?.includeArticleClicks ?? false;

  for (const read of history.storyReads) {
    present.add(read.perspective);
  }
  if (includeClicks) {
    for (const click of history.articleClicks) {
      present.add(click.perspective);
    }
  }

  for (const sourceName of sourceNames) {
    const group = ownerGroup(sourceName);
    const existing = ownerCounts.get(group.key);
    if (existing) existing.count += 1;
    else ownerCounts.set(group.key, { label: group.label, url: group.url, count: 1 });

    const tier = resolveOutletFactualityTier(sourceName);
    factualityCounts.set(tier, (factualityCounts.get(tier) ?? 0) + 1);
  }

  const ownerRows = [...ownerCounts.entries()]
    .map(([key, row]) => ({
      key,
      label: row.label,
      url: row.url,
      count: row.count,
      pct: pct(row.count, uniqueOutlets),
    }))
    .sort((a, b) => b.count - a.count);

  const topAny = ownerRows[0] ?? null;
  const topOwner = ownerRows.find((row) => row.key !== INDEPENDENT_OWNER_KEY) ?? null;
  const uniqueOwners = ownerRows.length;
  const presentPerspectives = GOVERNMENT_SPECTRUM_ORDER.filter((id) => present.has(id));
  const skippedPerspectives = GOVERNMENT_SPECTRUM_ORDER.filter((id) => !present.has(id));
  const factualityMaxPct = pct(Math.max(0, ...factualityCounts.values()), uniqueOutlets);

  const components = {
    outlets: outletNarrowness(uniqueOutlets),
    owners: ownerNarrowness(
      uniqueOutlets,
      uniqueOwners,
      topAny?.count ?? 0,
      topAny?.key === INDEPENDENT_OWNER_KEY,
    ),
    perspectives: perspectiveNarrowness(presentPerspectives.length),
    factuality: factualityMaxPct,
  };
  const score = Math.round(
    (components.outlets + components.owners + components.perspectives + components.factuality) / 4,
  );

  return {
    score,
    band: echoChamberBandFromScore(score),
    uniqueOutlets,
    uniqueOwners,
    topOwner,
    presentPerspectives,
    skippedPerspectives,
    factualityMaxPct,
    components,
  };
}

function joinEn(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0]!;
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function joinBn(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0]!;
  if (items.length === 2) return `${items[0]} ও ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, ও ${items[items.length - 1]}`;
}

export function echoChamberOwnerWhyEn(owner: EchoChamberTopOwner): string {
  return `${owner.pct}% of the papers you read are owned by ${owner.label}.`;
}

export function echoChamberOwnerWhyBn(owner: EchoChamberTopOwner): string {
  return `আপনার পড়া কাগজের ${owner.pct}% ${owner.label}-এর মালিকানায়।`;
}

export function echoChamberSkippedWhyEn(skipped: Perspective[]): string | null {
  if (skipped.length === 0) return null;
  const labels = skipped.map((id) => SKIPPED_SIDE_EN[id]);
  return `You skipped ${joinEn(labels)} coverage.`;
}

export function echoChamberSkippedWhyBn(skipped: Perspective[]): string | null {
  if (skipped.length === 0) return null;
  const labels = skipped.map((id) => spectrumCopy(id, "government").labelBn);
  return `আপনি ${joinBn(labels)} খবর এড়িয়ে গেছেন।`;
}

export function echoChamberWideWhyEn(): string {
  return "No single owner dominates, and you didn't skip a perspective bucket.";
}

export function echoChamberWideWhyBn(): string {
  return "কোনো এক মালিকের দাপট নেই, আর কোনো দিকও বাদ পড়েনি।";
}

export function echoChamberShareSnapshot(
  result: EchoChamberScore,
  options?: { includeWhy?: boolean },
): EchoChamberShareSnapshot | null {
  if (result.score === null || result.band === null) return null;
  const includeWhy = options?.includeWhy ?? false;
  const snapshot: EchoChamberShareSnapshot = {
    score: result.score,
    band: result.band,
    skipped:
      includeWhy && result.skippedPerspectives.length > 0 ? result.skippedPerspectives : [],
  };
  if (includeWhy && result.topOwner) {
    snapshot.ownerLabel = result.topOwner.label;
    snapshot.ownerPct = result.topOwner.pct;
  }
  return snapshot;
}

function firstParam(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string,
): string {
  if (input instanceof URLSearchParams) return input.get(key)?.trim() ?? "";
  const raw = input[key];
  if (Array.isArray(raw)) return raw[0]?.trim() ?? "";
  return raw?.trim() ?? "";
}

const PERSPECTIVE_SET = new Set<Perspective>(GOVERNMENT_SPECTRUM_ORDER);

export function parseEchoChamberShareSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): EchoChamberShareSnapshot | null {
  const scoreRaw = Number(firstParam(input, "s"));
  if (!Number.isInteger(scoreRaw) || scoreRaw < 0 || scoreRaw > 100) return null;
  const band = echoChamberBandFromScore(scoreRaw);

  const ownerLabel = normalizePlainField(firstParam(input, "o")).slice(0, OWNER_LABEL_MAX);
  const ownerPctRaw = Number(firstParam(input, "op"));
  const ownerPct =
    Number.isInteger(ownerPctRaw) && ownerPctRaw >= 0 && ownerPctRaw <= 100 ? ownerPctRaw : undefined;

  const skipped = firstParam(input, "p")
    .split(",")
    .map((part) => part.trim())
    .filter((part): part is Perspective => PERSPECTIVE_SET.has(part as Perspective));

  return {
    score: scoreRaw,
    band,
    ...(ownerLabel ? { ownerLabel } : {}),
    ...(ownerLabel && ownerPct !== undefined ? { ownerPct } : {}),
    skipped,
  };
}

export function echoChamberShareSearchParams(snapshot: EchoChamberShareSnapshot): URLSearchParams {
  const params = new URLSearchParams();
  params.set("s", String(snapshot.score));
  params.set("b", snapshot.band);
  if (snapshot.ownerLabel) {
    params.set("o", snapshot.ownerLabel);
    if (snapshot.ownerPct !== undefined) params.set("op", String(snapshot.ownerPct));
  }
  if (snapshot.skipped.length > 0) params.set("p", snapshot.skipped.join(","));
  return params;
}

export function echoChamberSharePath(snapshot: EchoChamberShareSnapshot): string {
  return `/echo-chamber?${echoChamberShareSearchParams(snapshot).toString()}`;
}

export function echoChamberShareCardPath(snapshot: EchoChamberShareSnapshot): string {
  return `/api/echo-chamber/share-card?${echoChamberShareSearchParams(snapshot).toString()}`;
}

export function buildEchoChamberShareUrl(snapshot: EchoChamberShareSnapshot, origin?: string): string {
  const base = (origin ?? resolvePublicSiteOrigin()).replace(/\/$/, "");
  const path = echoChamberSharePath(snapshot);
  return base ? `${base}${path}` : path;
}

export function echoChamberShareTitle(snapshot: EchoChamberShareSnapshot): string {
  return `My echo chamber score is ${snapshot.score} — ${ECHO_CHAMBER_BAND_LABEL_EN[snapshot.band].toLowerCase()}`;
}

export function echoChamberShareBody(snapshot: EchoChamberShareSnapshot): string {
  const lines: string[] = [];
  if (snapshot.ownerLabel && snapshot.ownerPct !== undefined) {
    lines.push(
      echoChamberOwnerWhyEn({
        key: snapshot.ownerLabel,
        label: snapshot.ownerLabel,
        url: null,
        count: 0,
        pct: snapshot.ownerPct,
      }),
    );
  }
  const skipped = echoChamberSkippedWhyEn(snapshot.skipped);
  if (skipped) lines.push(skipped);
  if (lines.length === 0) {
    lines.push("One number from unique outlets, owners, missing perspectives, and factuality mix.");
  }
  return lines.join(" ");
}

export function echoChamberShareCaption(snapshot: EchoChamberShareSnapshot, pageUrl: string): string {
  const title = echoChamberShareTitle(snapshot);
  const body = echoChamberShareBody(snapshot);
  return `${title}\n\n${body}\n\n${pageUrl}`;
}
