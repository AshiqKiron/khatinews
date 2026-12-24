import { hydrateClientStories } from "@/lib/client-story-hydrate";
import { DEMO_STORIES, type Story } from "@/lib/demo-data";
import { HOME_TOP_STORIES_LIMIT } from "@/lib/subscription-features";

/** Instant home grid before `/api/feed/top` returns; each demo cluster has multiple outlets for the spectrum bar. */
export function homeFeedDemoStories(): Story[] {
  return hydrateClientStories(DEMO_STORIES.slice(0, HOME_TOP_STORIES_LIMIT));
}