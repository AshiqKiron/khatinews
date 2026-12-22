import { formatIntegerBn } from "@/lib/bn-numerals";
import { getSourceById, type StoryArticle } from "@/lib/demo-data";
import {
  formatHeadlineEditClock,
  headlineEdits,
  type HeadlineEditView,
} from "@/lib/first-headline";

/** Same pinned cluster as first-headline so the tell is visible on home. */
export const QUIET_HEADLINE_EDITS_PREVIEW_SLUG = "first-headline-greptar";

export type HeadlineSnapshot = {
  url: string;
  headline: string;
  sourceName: string;
};

export type QuietHeadlineEditRecord = {
  url: string;
  sourceName: string;
  originalHeadline: string;
  currentHeadline: string;
  firstSeenAt: string;
  editedAt: string;
  correctionNoted: boolean;
};

export type QuietHeadlineEditView = HeadlineEditView & {
  firstSeenAt: string;
  editedAt: string;
};

function sourceNameForArticle(article: StoryArticle): string {
  const source = getSourceById(article.sourceId);
  return source?.nameBn ?? article.sourceName ?? source?.name ?? article.sourceId;
}

function normalizeHeadline(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Headlines as the reader first saw them. Preview slug stores the pre-edit line. */
export function snapshotsFromArticles(
  articles: StoryArticle[],
  options?: { preferOriginal?: boolean },
): HeadlineSnapshot[] {
  const preferOriginal = options?.preferOriginal ?? false;
  const snapshots: HeadlineSnapshot[] = [];
  for (const article of articles) {
    const url = article.url.trim();
    const original = article.originalHeadline?.trim() ?? "";
    const current = article.headline.trim();
    const headline =
      preferOriginal && original && original !== current ? original : current;
    if (!url || !headline) continue;
    snapshots.push({
      url,
      headline,
      sourceName: sourceNameForArticle(article),
    });
  }
  return snapshots;
}

export function quietEditViewFromRecord(
  record: QuietHeadlineEditRecord,
  article?: StoryArticle,
): QuietHeadlineEditView {
  const previewTitle = article?.socialPreview?.title?.trim() || record.originalHeadline;
  const image = article?.socialPreview?.imageUrl?.trim() || "";
  return {
    key: record.url,
    sourceName: record.sourceName,
    url: record.url,
    host: (() => {
      try {
        return new URL(record.url).hostname.replace(/^www\./, "");
      } catch {
        return "";
      }
    })(),
    originalHeadline: record.originalHeadline,
    currentHeadline: record.currentHeadline,
    previewTitle,
    previewImageUrl: image || null,
    clock: formatHeadlineEditClock(record.firstSeenAt, record.editedAt),
    correctionNoted: record.correctionNoted,
    firstSeenAt: record.firstSeenAt,
    editedAt: record.editedAt,
  };
}

export function detectQuietHeadlineEdits(input: {
  snapshots: HeadlineSnapshot[];
  articles: StoryArticle[];
  firstOpenedAt: string;
  nowIso?: string;
}): QuietHeadlineEditRecord[] {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const byUrl = new Map(input.snapshots.map((row) => [row.url, row]));
  const edits: QuietHeadlineEditRecord[] = [];

  for (const article of input.articles) {
    const url = article.url.trim();
    const snapshot = byUrl.get(url);
    if (!snapshot) continue;

    const current = normalizeHeadline(article.headline);
    const original = normalizeHeadline(snapshot.headline);
    if (!current || !original || original === current) continue;

    const ingestEditedAt = article.headlineEditedAt?.trim() ?? "";
    const editedAt =
      ingestEditedAt && Date.parse(ingestEditedAt) >= Date.parse(input.firstOpenedAt)
        ? ingestEditedAt
        : nowIso;

    edits.push({
      url,
      sourceName: snapshot.sourceName || sourceNameForArticle(article),
      originalHeadline: snapshot.headline.trim(),
      currentHeadline: article.headline.trim(),
      firstSeenAt: input.firstOpenedAt,
      editedAt,
      correctionNoted: Boolean(article.correctionNoted),
    });
  }

  return edits;
}

/** Ingest-time quiet edits (first wording vs page now), used before a personal snapshot exists. */
export function ingestQuietHeadlineEdits(articles: StoryArticle[]): QuietHeadlineEditView[] {
  return headlineEdits(articles).map((edit) => {
    const article = articles.find((row) => row.url === edit.url);
    return {
      ...edit,
      firstSeenAt: article?.originalSeenAt ?? "",
      editedAt: article?.headlineEditedAt ?? "",
    };
  });
}

export function mergeQuietHeadlineEditRecords(
  previous: QuietHeadlineEditRecord[],
  next: QuietHeadlineEditRecord[],
): QuietHeadlineEditRecord[] {
  const byUrl = new Map(previous.map((row) => [row.url, row]));
  for (const row of next) {
    const existing = byUrl.get(row.url);
    if (!existing) {
      byUrl.set(row.url, row);
      continue;
    }
    byUrl.set(row.url, {
      ...existing,
      currentHeadline: row.currentHeadline,
      editedAt: existing.editedAt || row.editedAt,
      correctionNoted: existing.correctionNoted || row.correctionNoted,
      sourceName: existing.sourceName || row.sourceName,
    });
  }
  return [...byUrl.values()];
}

export function quietHeadlineEditCountEn(deskCount: number): string {
  const desks = deskCount === 1 ? "desk" : "desks";
  return `${deskCount} ${desks} changed a headline after you opened the story`;
}

export function quietHeadlineEditCountBn(deskCount: number): string {
  return `${formatIntegerBn(deskCount)}টি ডেস্ক আপনি খবর খোলার পর শিরোনাম বদলেছে`;
}

export function quietHeadlineEditCardTeaserEn(deskCount: number): string {
  const desks = deskCount === 1 ? "desk" : "desks";
  return `${deskCount} ${desks} changed a headline`;
}

export function quietHeadlineEditCardTeaserBn(deskCount: number): string {
  return `${formatIntegerBn(deskCount)}টি ডেস্ক শিরোনাম বদলেছে`;
}

export type QuietHeadlineEditsDigest = {
  deskCount: number;
  storyCount: number;
  edits: QuietHeadlineEditView[];
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function isWithinPastWeek(iso: string, now: Date = new Date()): boolean {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return false;
  return now.getTime() - t <= WEEK_MS && t <= now.getTime() + 60_000;
}

export function digestFromEditRecords(
  rows: Array<{
    slug: string;
    readAt?: string;
    firstOpenedAt?: string;
    edits: QuietHeadlineEditRecord[];
    articles?: StoryArticle[];
  }>,
  now: Date = new Date(),
): QuietHeadlineEditsDigest {
  const byUrl = new Map<string, QuietHeadlineEditView>();
  const slugs = new Set<string>();

  for (const row of rows) {
    if (row.edits.length === 0) continue;
    const openedThisWeek =
      isWithinPastWeek(row.readAt ?? "", now) || isWithinPastWeek(row.firstOpenedAt ?? "", now);
    for (const record of row.edits) {
      const editThisWeek =
        isWithinPastWeek(record.editedAt, now) || isWithinPastWeek(record.firstSeenAt, now);
      if (!openedThisWeek && !editThisWeek) continue;
      slugs.add(row.slug);
      const article = row.articles?.find((item) => item.url === record.url);
      byUrl.set(record.url, quietEditViewFromRecord(record, article));
    }
  }

  const edits = [...byUrl.values()].sort((a, b) => Date.parse(b.editedAt) - Date.parse(a.editedAt));
  return {
    deskCount: edits.length,
    storyCount: slugs.size,
    edits,
  };
}
