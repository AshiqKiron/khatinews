import type { Article } from "@/lib/api";
import { getSourceById, type Story } from "@/lib/demo-data";
import { parseStoryTopicId } from "@/lib/story-topics";

function categoryForFeedArticle(article: Article): { category: string; categoryBn: string } {
  const category = article.cluster_category?.trim();
  const categoryBn = article.cluster_category_bn?.trim();
  if (category && categoryBn) return { category, categoryBn };
  if (category) return { category, categoryBn: category };
  return { category: "News", categoryBn: "সংবাদ" };
}

/** Minimal story shell so `CoverageBar` can score one ingested article row. */
export function storyForFeedArticle(article: Article): Story {
  const source = getSourceById(String(article.source_id));
  const publishedAt = article.published_at ?? new Date().toISOString();
  const { category, categoryBn } = categoryForFeedArticle(article);
  const topicId = parseStoryTopicId(article.cluster_topic_id) ?? undefined;

  return {
    slug: article.cluster_slug ?? `article-${article.id}`,
    title: article.title,
    titleBn: article.title,
    summary: "",
    summaryBn: "",
    category,
    categoryBn,
    topicId,
    isBlindspot: false,
    perspectiveSummaries: {},
    updatedAt: publishedAt,
    articles: [
      {
        sourceId: String(article.source_id),
        headline: article.title,
        url: article.url,
        excerpt: article.excerpt ?? "",
        publishedAt,
        sourceName: article.source_name ?? source?.name,
        biasScore: article.bias_score ?? source?.biasScore,
        perspective: article.perspective ?? undefined,
        isRumor: article.is_rumor || undefined,
      },
    ],
  };
}