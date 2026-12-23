import { BD_SOURCES } from "@/lib/demo-data";
import type { Factuality } from "@/lib/perspectives";

/** Outlet-level factuality buckets (Ground News–style spectrum on profile). */
export type FactualityTier = "very_low" | "low" | "mixed" | "high" | "very_high";

export const FACTUALITY_TIER_ORDER: readonly FactualityTier[] = [
  "very_low",
  "low",
  "mixed",
  "high",
  "very_high",
] as const;

export const FACTUALITY_TIER_LABEL: Record<FactualityTier, string> = {
  very_low: "Very Low",
  low: "Low",
  mixed: "Mixed",
  high: "High",
  very_high: "Very High",
};

export const FACTUALITY_TIER_LABEL_BN: Record<FactualityTier, string> = {
  very_low: "খুব কম",
  low: "কম",
  mixed: "মিশ্র",
  high: "উচ্চ",
  very_high: "খুব উচ্চ",
};

export const FACTUALITY_TIER_BAR_CLASS: Record<FactualityTier, string> = {
  very_low: "bg-red-700",
  low: "bg-orange-600",
  mixed: "bg-amber-500",
  high: "bg-lime-600",
  very_high: "bg-green-700",
};

/** Strong reporting practices — High + Very High tiers in the profile headline. */
export function isHighFactualityTier(tier: FactualityTier): boolean {
  return tier === "high" || tier === "very_high";
}

const SOURCE_BY_NAME = new Map(BD_SOURCES.map((s) => [s.name.toLowerCase(), s]));

/** Outlets we grade at the top of the MBFC-style ladder while seed `factuality` stays `high`. */
const VERY_HIGH_OUTLET_NAMES = new Set([
  "BBC Bangla",
  "DW Bangla",
  "Al Jazeera Bangla",
  "Voice of America Bangla",
  "The Daily Star",
  "bdnews24.com",
]);

const VERY_LOW_OUTLET_NAMES = new Set<string>([]);

function tierFromSeedFactuality(sourceName: string, grade: Factuality): FactualityTier {
  if (grade === "low") {
    return VERY_LOW_OUTLET_NAMES.has(sourceName) ? "very_low" : "low";
  }
  if (grade === "mixed") return "mixed";
  if (VERY_HIGH_OUTLET_NAMES.has(sourceName)) return "very_high";
  return "high";
}

/** Resolve an outlet name to a display tier (defaults to Mixed when unknown). */
export function resolveOutletFactualityTier(sourceName: string): FactualityTier {
  const trimmed = sourceName.trim();
  if (!trimmed) return "mixed";
  const known = SOURCE_BY_NAME.get(trimmed.toLowerCase());
  if (!known) return "mixed";
  return tierFromSeedFactuality(known.name, known.factuality);
}