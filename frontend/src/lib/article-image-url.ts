import { safeImageSrc } from "@/lib/safe-url";

/** Static fallback when RSS / cluster payloads omit `image_url`. */

export const STORY_IMAGE_PLACEHOLDER = "/article-placeholder.svg";

/** Legacy path — still treated as placeholder in {@link ArticleImage}. */
export const LEGACY_STORY_IMAGE_PLACEHOLDER = "/story-placeholder.svg";

export function isArticlePlaceholderSrc(src: string): boolean {
  return (
    src === STORY_IMAGE_PLACEHOLDER ||
    src === LEGACY_STORY_IMAGE_PLACEHOLDER ||
    src.endsWith("/article-placeholder.svg") ||
    src.endsWith("/story-placeholder.svg")
  );
}

export function resolveArticleImageUrl(imageUrl?: string | null): string {
  return safeImageSrc(imageUrl, STORY_IMAGE_PLACEHOLDER);
}

/** RSS lead image, then frozen share-card image from first ingest. */
export function resolveFeedArticleImageUrl(article: {
  image_url?: string | null;
  social_preview_image_url?: string | null;
}): string {
  return resolveArticleImageUrl(article.image_url ?? article.social_preview_image_url);
}

export function resolveStoryLeadImageUrl(story: {
  slug: string;
  articles: { imageUrl?: string; socialPreview?: { imageUrl?: string } }[];
}): string {
  for (const article of story.articles) {
    const candidates = [article.imageUrl, article.socialPreview?.imageUrl];
    for (const candidate of candidates) {
      const safe = safeImageSrc(candidate, STORY_IMAGE_PLACEHOLDER);
      if (safe !== STORY_IMAGE_PLACEHOLDER) return safe;
    }
  }
  return STORY_IMAGE_PLACEHOLDER;
}

/** Real lead photo only — null when RSS / preview omitted or resolved to the static placeholder. */
export function optionalStoryLeadImageUrl(story: Parameters<typeof resolveStoryLeadImageUrl>[0]): string | null {
  const resolved = resolveStoryLeadImageUrl(story);
  return isArticlePlaceholderSrc(resolved) ? null : resolved;
}

/** Real article photo only — null when missing or placeholder. */
export function optionalArticleImageUrl(imageUrl?: string | null): string | null {
  if (imageUrl == null || !String(imageUrl).trim()) return null;
  const resolved = resolveArticleImageUrl(imageUrl);
  return isArticlePlaceholderSrc(resolved) ? null : resolved;
}
