import type { MediaOwnership } from "@/lib/source-media-ownership";

export const OWNER_TYPES = [
  "Media Conglomerates",
  "Private Equity",
  "Individual",
  "Government",
  "Telecom",
  "Corporation",
  "Independent",
  "Other",
] as const;

export type OwnerType = (typeof OWNER_TYPES)[number];

const OWNER_TYPE_RANK: Record<OwnerType, number> = {
  "Media Conglomerates": 0,
  Corporation: 1,
  Independent: 2,
  Individual: 3,
  Government: 4,
  Telecom: 5,
  "Private Equity": 6,
  Other: 7,
};

const MEDIA_CONGLOMERATE_PARENTS = new Set(
  [
    "Transcom Group",
    "Jamuna Group",
    "Gemcon Group",
    "Orion Group",
    "City Group",
    "Bashundhara Group",
    "Ha-Meem Group",
    "US-Bangla Group",
    "Impress Group",
    "East West Media Group PLC",
    "Ittefaq Group of Publications Ltd.",
  ].map(normalizeOwnerKey),
);

const CORPORATE_SUFFIX_RE =
  /\b(ltd|limited|llc|corp|corporation|plc|pvt|private|publications|company|co\.|holdings|group)\b/i;

const GOVERNMENT_RE =
  /\b(government|ministry|ministries|state-owned|public broadcaster|sangbad sangstha|bangladesh television|\bbtv\b)\b/i;

const TELECOM_RE =
  /\b(grameenphone|robi axiata|\brobi\b|banglalink|teletalk|telecom|mobile operator)\b/i;

const PRIVATE_EQUITY_RE =
  /\b(private equity|venture capital|capital partners|\bpe firm\b|investment partners)\b/i;

const MEDIA_CONGLOMERATE_RE =
  /\b(media group|east west media|multi.?media|broadcasting corporation|world service)\b/i;

function normalizeOwnerKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function looksLikeIndividualName(name: string): boolean {
  const label = name.trim();
  if (!label || CORPORATE_SUFFIX_RE.test(label)) return false;
  const parts = label.split(/\s+/).filter(Boolean);
  if (parts.length < 2 || parts.length > 5) return false;
  return parts.every((part) => /^[\p{L}'.-]+$/u.test(part) && /^[A-Z\d]/u.test(part));
}

function isMediaConglomerate(ownerName: string, parentName: string | null): boolean {
  const parentKey = parentName ? normalizeOwnerKey(parentName) : "";
  if (parentKey && MEDIA_CONGLOMERATE_PARENTS.has(parentKey)) return true;
  const ownerKey = normalizeOwnerKey(ownerName);
  if (MEDIA_CONGLOMERATE_PARENTS.has(ownerKey)) return true;
  const haystack = `${parentName ?? ""} ${ownerName}`;
  return MEDIA_CONGLOMERATE_RE.test(haystack);
}

/** Classifies publisher ownership for coverage sidebar and analytics. */
export function classifyOwnerType(
  ownership: MediaOwnership | null,
  _sourceName?: string,
): OwnerType {
  if (!ownership) return "Other";

  const ownerName = ownership.owner.name.trim();
  const parentName = ownership.parent?.name.trim() || null;
  if (!ownerName) return "Other";

  const combined = `${ownerName} ${parentName ?? ""}`;
  if (GOVERNMENT_RE.test(combined)) return "Government";
  if (TELECOM_RE.test(combined)) return "Telecom";
  if (PRIVATE_EQUITY_RE.test(combined)) return "Private Equity";
  if (looksLikeIndividualName(ownerName)) return "Individual";
  if (isMediaConglomerate(ownerName, parentName)) return "Media Conglomerates";

  if (!parentName) return "Independent";

  if (CORPORATE_SUFFIX_RE.test(ownerName) || CORPORATE_SUFFIX_RE.test(parentName)) {
    return "Corporation";
  }

  return "Other";
}

/** Picks the owner-type bucket that covers the most outlets in a cluster. */
export function pickDominantOwnerType(counts: Partial<Record<OwnerType, number>>): OwnerType | null {
  let bestType: OwnerType | null = null;
  let bestCount = 0;
  for (const type of OWNER_TYPES) {
    const n = counts[type] ?? 0;
    if (n > bestCount) {
      bestCount = n;
      bestType = type;
      continue;
    }
    if (
      n === bestCount &&
      bestType &&
      n > 0 &&
      OWNER_TYPE_RANK[type] < OWNER_TYPE_RANK[bestType]
    ) {
      bestType = type;
    }
  }
  return bestCount > 0 ? bestType : null;
}