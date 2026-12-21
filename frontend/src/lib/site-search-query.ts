import { normalizePlainField } from "@/lib/text-input";

const MIN_SEARCH_CHARS = 2;
const MAX_SEARCH_CHARS = 200;

/** Normalize a header or URL search string; returns empty when too short to query. */
export function normalizeSiteSearchQuery(raw: string | null | undefined): string {
  const cleaned = normalizePlainField(raw ?? "");
  if (cleaned.length < MIN_SEARCH_CHARS) return "";
  if (cleaned.length > MAX_SEARCH_CHARS) return cleaned.slice(0, MAX_SEARCH_CHARS);
  return cleaned;
}

export const SITE_SEARCH_MIN_CHARS = MIN_SEARCH_CHARS;