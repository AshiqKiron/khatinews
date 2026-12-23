import { getSourceById, type Story, type StoryArticle } from "@/lib/demo-data";
import type { Factuality, Perspective } from "@/lib/perspectives";
import { PERSPECTIVE_META } from "@/lib/perspectives";
import {
  isInternationalSourceName,
  resolveArticlePerspective,
  type SourcePerspectiveLookup,
} from "@/lib/source-perspective";
import { topicIdForStory } from "@/lib/story-topics";
import {
  classifyOwnerType,
  pickDominantOwnerType,
  type OwnerType,
} from "@/lib/owner-type";
import {
  lookupMediaOwnership,
  mediaOwnershipFromLinks,
  type MediaOwnership,
} from "@/lib/source-media-ownership";

export type StoryArticleMeta = {
  sourceName?: string;
  biasScore?: number | null;
};

export type ArticleWithSource = StoryArticle & {
  sourceName: string;
  perspective: Perspective;
  factuality: string;
  mediaOwnership: MediaOwnership | null;
};

export type EnrichArticlesOptions = {
  lookup?: SourcePerspectiveLookup;
  articleMeta?: Record<string, StoryArticleMeta>;
};

function articlePerspective(
  story: Story,
  article: StoryArticle,
  lookup?: SourcePerspectiveLookup,
  meta?: StoryArticleMeta,
): Perspective {
  return resolveArticlePerspective(
    article.sourceId,
    {
      perspective: article.perspective,
      sourceName: meta?.sourceName ?? article.sourceName,
      headline: article.headline,
      excerpt: article.excerpt,
      topicId: topicIdForStory(story),
    },
    lookup,
  );
}

export function enrichArticles(story: Story, options?: EnrichArticlesOptions): ArticleWithSource[] {
  return story.articles.map((article) => {
    const source = getSourceById(article.sourceId);
    const meta = options?.articleMeta?.[article.sourceId];
    const perspective = articlePerspective(story, article, options?.lookup, meta);
    const sourceName = meta?.sourceName ?? article.sourceName ?? source?.name ?? article.sourceId;
    return {
      ...article,
      sourceName,
      perspective,
      factuality: source?.factuality ?? "mixed",
      mediaOwnership:
        mediaOwnershipFromLinks(
          article.ownerName,
          article.ownerUrl,
          article.parentName,
          article.parentUrl,
        ) ?? lookupMediaOwnership(sourceName),
    };
  });
}

export function coverageCounts(story: Story, options?: EnrichArticlesOptions): Record<Perspective, number> {
  const counts = Object.keys(PERSPECTIVE_META).reduce(
    (acc, key) => {
      acc[key as Perspective] = 0;
      return acc;
    },
    {} as Record<Perspective, number>,
  );

  for (const article of story.articles) {
    const meta =
      options?.articleMeta?.[article.sourceId] ??
      (article.sourceName || article.biasScore !== undefined
        ? { sourceName: article.sourceName, biasScore: article.biasScore }
        : undefined);
    counts[articlePerspective(story, article, options?.lookup, meta)] += 1;
  }
  return counts;
}

export function dominantBlindspot(story: Story): Perspective | null {
  if (!story.isBlindspot || !story.blindspotPerspective) return null;
  return story.blindspotPerspective;
}

export type CoverageStats = {
  total: number;
  counts: Record<Perspective, number>;
  dominantPerspective: Perspective;
  dominantPercent: number;
  lastUpdatedIso: string;
};

/** Earliest article publish time, or cluster `updatedAt` when no articles. */
export function storyPublishedIso(story: Story): string {
  let earliestMs: number | null = null;

  for (const article of story.articles) {
    const articleMs = Date.parse(article.publishedAt);
    if (Number.isNaN(articleMs)) continue;
    if (earliestMs === null || articleMs < earliestMs) {
      earliestMs = articleMs;
    }
  }

  if (earliestMs !== null) {
    return new Date(earliestMs).toISOString();
  }

  const fallbackMs = Date.parse(story.updatedAt);
  return Number.isNaN(fallbackMs) ? new Date().toISOString() : story.updatedAt;
}

function storyLastUpdatedIso(story: Story): string {
  let latestMs = Date.parse(story.updatedAt);
  if (Number.isNaN(latestMs)) latestMs = 0;

  for (const article of story.articles) {
    const articleMs = Date.parse(article.publishedAt);
    if (!Number.isNaN(articleMs) && articleMs > latestMs) {
      latestMs = articleMs;
    }
  }

  return new Date(latestMs).toISOString();
}

export type CoverageLeanBucket = "left" | "center" | "right";

export type CoverageLeanBuckets = Record<CoverageLeanBucket, number>;

function perspectiveToLeanBucket(perspective: Perspective): CoverageLeanBucket {
  if (perspective === "opposition") return "left";
  if (perspective === "establishment") return "right";
  return "center";
}

export type CoverageLocaleCounts = {
  /** Domestic Bangladesh outlets in this cluster. */
  local: number;
  /** Foreign or international broadcasters (BBC Bangla, DW, etc.). */
  international: number;
};

/** Counts articles by domestic vs international outlet (overlay, not a stance). */
export function coverageLocaleCounts(
  story: Story,
  options?: EnrichArticlesOptions,
): CoverageLocaleCounts {
  const counts: CoverageLocaleCounts = { local: 0, international: 0 };
  for (const article of enrichArticles(story, options)) {
    if (isInternationalSourceName(article.sourceName)) counts.international += 1;
    else counts.local += 1;
  }
  return counts;
}

/** Article counts on a left / center / right lean axis (opposition / neutral+intl / establishment). */
export function coverageLeanBuckets(
  story: Story,
  options?: EnrichArticlesOptions,
): CoverageLeanBuckets {
  const buckets: CoverageLeanBuckets = { left: 0, center: 0, right: 0 };
  for (const article of enrichArticles(story, options)) {
    buckets[perspectiveToLeanBucket(article.perspective)] += 1;
  }
  return buckets;
}

export function dominantLeanBucket(buckets: CoverageLeanBuckets): {
  bucket: CoverageLeanBucket;
  percent: number;
  total: number;
} {
  const total = buckets.left + buckets.center + buckets.right;
  let bucket: CoverageLeanBucket = "center";
  let best = 0;
  for (const key of ["left", "center", "right"] as const) {
    if (buckets[key] > best) {
      best = buckets[key];
      bucket = key;
    }
  }
  const percent = total > 0 ? Math.round((best / total) * 100) : 0;
  return { bucket, percent, total };
}

const FACTUALITY_RANK: Record<Factuality, number> = { high: 3, mixed: 2, low: 1 };

/** Most common outlet factuality grade in this cluster. */
export function clusterDominantFactuality(story: Story): Factuality | null {
  if (story.articles.length === 0) return null;
  const counts: Record<Factuality, number> = { high: 0, mixed: 0, low: 0 };
  for (const article of enrichArticles(story)) {
    const grade = article.factuality as Factuality;
    if (grade in counts) counts[grade] += 1;
  }
  let best: Factuality = "mixed";
  let bestCount = 0;
  for (const grade of Object.keys(counts) as Factuality[]) {
    const n = counts[grade];
    if (n > bestCount || (n === bestCount && FACTUALITY_RANK[grade] > FACTUALITY_RANK[best])) {
      bestCount = n;
      best = grade;
    }
  }
  return bestCount > 0 ? best : null;
}

/** Display label for outlet factuality on coverage surfaces (mixed → Medium). */
export function factualityDisplayLabel(grade: Factuality): "Low" | "Medium" | "High" {
  if (grade === "high") return "High";
  if (grade === "low") return "Low";
  return "Medium";
}

/** Dominant owner-type bucket across outlets in this cluster. */
export function clusterTopOwnerType(story: Story): OwnerType | null {
  const counts: Partial<Record<OwnerType, number>> = {};
  for (const article of enrichArticles(story)) {
    const type = classifyOwnerType(article.mediaOwnership, article.sourceName);
    counts[type] = (counts[type] ?? 0) + 1;
  }
  return pickDominantOwnerType(counts);
}

export function coverageStats(story: Story, options?: EnrichArticlesOptions): CoverageStats | null {
  if (story.articles.length === 0) return null;

  const counts = coverageCounts(story, options);
  const total = story.articles.length;

  let dominantPerspective: Perspective = "neutral";
  let bestCount = 0;
  for (const perspective of Object.keys(PERSPECTIVE_META) as Perspective[]) {
    const n = counts[perspective];
    if (n > bestCount) {
      bestCount = n;
      dominantPerspective = perspective;
    }
  }

  const dominantPercent = total > 0 ? Math.round((bestCount / total) * 100) : 0;

  return {
    total,
    counts,
    dominantPerspective,
    dominantPercent,
    lastUpdatedIso: storyLastUpdatedIso(story),
  };
}
