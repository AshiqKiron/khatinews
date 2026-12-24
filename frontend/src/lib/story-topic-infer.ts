import type { Story } from "@/lib/demo-data";
import { firstMatchingTopicId } from "@/lib/spectrum-matcher";
import { type StoryTopicId, parseStoryTopicId } from "@/lib/story-topics";

export const STORY_TOPIC_PRIORITY: Record<Exclude<StoryTopicId, "all">, number> = {
  news: 0,
  opinion: 1,
  world: 2,
  entertainment: 3,
  technology: 4,
  health: 5,
  education: 6,
  energy: 7,
  crime: 8,
  sports: 10,
  environment: 20,
  economy: 30,
  politics: 40,
};

function normalizeHaystack(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

export function topicHaystackFromArticleUrl(url: string | undefined): string {
  const raw = (url ?? "").trim();
  if (!raw) return "";
  try {
    const path = decodeURIComponent(new URL(raw).pathname);
    if (!path || path === "/") return "";
    return normalizeHaystack(path.split("/").filter(Boolean).join(" ").replace(/[-_]/g, " "));
  } catch {
    return "";
  }
}

/** Mirror backend `first_matching_topic_id` for feed spectrum mode. */
export function inferTopicIdFromHaystack(haystack: string): Exclude<StoryTopicId, "all"> | null {
  const pick = firstMatchingTopicId(haystack);
  if (!pick) return null;
  const parsed = parseStoryTopicId(pick);
  if (!parsed || parsed === "all") return null;
  return parsed;
}

function inferTopicFromArticle(
  article: Pick<Story["articles"][number], "headline" | "excerpt" | "url">,
): Exclude<StoryTopicId, "all"> | null {
  const urlBlob = topicHaystackFromArticleUrl(article.url);
  const fromUrl = inferTopicIdFromHaystack(urlBlob);
  if (fromUrl) return fromUrl;
  const titleBlob = `${article.headline}\n${article.excerpt ?? ""}`;
  return inferTopicIdFromHaystack(titleBlob);
}

function considerTopic(
  guessed: Exclude<StoryTopicId, "all"> | null,
  best: { id: Exclude<StoryTopicId, "all">; priority: number },
): { id: Exclude<StoryTopicId, "all">; priority: number } {
  if (!guessed) return best;
  const prio = STORY_TOPIC_PRIORITY[guessed] ?? 0;
  if (prio > best.priority) return { id: guessed, priority: prio };
  return best;
}

/** When API still says `news`, infer from cluster title, article URLs, and headlines. */
export function inferTopicIdFromStoryContent(story: {
  articles?: Story["articles"];
  title?: string;
  titleBn?: string;
}): Exclude<StoryTopicId, "all"> {
  let best: { id: Exclude<StoryTopicId, "all">; priority: number } = {
    id: "news",
    priority: STORY_TOPIC_PRIORITY.news,
  };
  const lead = [story.titleBn, story.title].filter(Boolean).join("\n");
  best = considerTopic(inferTopicIdFromHaystack(lead), best);
  for (const article of story.articles ?? []) {
    best = considerTopic(inferTopicFromArticle(article), best);
  }
  return best.id;
}

export function pickTopicIdByPriority(
  a: Exclude<StoryTopicId, "all">,
  b: Exclude<StoryTopicId, "all">,
): Exclude<StoryTopicId, "all"> {
  return (STORY_TOPIC_PRIORITY[a] ?? 0) >= (STORY_TOPIC_PRIORITY[b] ?? 0) ? a : b;
}