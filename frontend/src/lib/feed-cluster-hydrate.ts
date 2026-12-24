import { hydrateClientStory } from "@/lib/client-story-hydrate";
import type { Story } from "@/lib/demo-data";
import { storyApiPath } from "@/lib/story-share";

/** Home/browse spectrum bars need at least two outlets on the same story. */
export const FEED_SPECTRUM_MIN_ARTICLES = 2;

export function storyNeedsClusterHydrate(story: Story): boolean {
  return story.articles.length < FEED_SPECTRUM_MIN_ARTICLES;
}

export async function fetchHydratedClusterStory(slug: string): Promise<Story | null> {
  try {
    const response = await fetch(storyApiPath(slug));
    if (!response.ok) return null;
    const payload = (await response.json()) as { story?: Story };
    const story = payload.story;
    if (!story?.articles?.length) return null;
    return hydrateClientStory(story);
  } catch {
    return null;
  }
}

export function mergeHydratedClusterStory(existing: Story, hydrated: Story): Story {
  if (hydrated.articles.length <= existing.articles.length) {
    return existing;
  }
  return hydrateClientStory({ ...existing, ...hydrated, articles: hydrated.articles });
}

export function pickRicherArticles(prev: Story, next: Story): Story["articles"] {
  if (next.articles.length > prev.articles.length) return next.articles;
  if (prev.articles.length > next.articles.length) return prev.articles;
  return next.articles;
}

export function richestArticleList(...sources: Story[]): Story["articles"] {
  let best: Story["articles"] = [];
  for (const story of sources) {
    if (story.articles.length > best.length) best = story.articles;
  }
  return best;
}