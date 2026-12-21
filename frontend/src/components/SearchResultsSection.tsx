"use client";

import { useState } from "react";

import { LoadMoreButton } from "@/components/LoadMoreButton";
import { StoryFeedCard } from "@/components/StoryFeedCard";
import type { Story } from "@/lib/demo-data";
import { FEED_PAGE_SIZE } from "@/lib/subscription-features";

type Props = {
  query: string;
  initialStories: Story[];
  total: number;
};

export function SearchResultsSection({ query, initialStories, total }: Props) {
  const [stories, setStories] = useState(initialStories);
  const [feedTotal, setFeedTotal] = useState(total);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  const canLoadMore = stories.length < feedTotal;

  async function loadMore() {
    if (pending || !canLoadMore) return;
    setPending(true);
    setError(false);
    try {
      const params = new URLSearchParams({
        q: query,
        limit: String(FEED_PAGE_SIZE),
        offset: String(stories.length),
      });
      const response = await fetch(`/api/search?${params.toString()}`);
      if (!response.ok) {
        setError(true);
        return;
      }
      const payload = (await response.json()) as {
        stories?: Story[];
        total?: number;
        fromApi?: boolean;
      };
      if (payload.fromApi === false && stories.length > 0) {
        setFeedTotal(stories.length);
        return;
      }
      const incoming = payload.stories ?? [];
      const seen = new Set(stories.map((story) => story.slug));
      const extra = incoming.filter((story) => !seen.has(story.slug));
      if (incoming.length === 0 || extra.length === 0) {
        setFeedTotal(stories.length);
        return;
      }
      setStories((current) => [...current, ...extra]);
      if (typeof payload.total === "number") setFeedTotal(payload.total);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  if (stories.length === 0) {
    return (
      <p className="text-zinc-400">
        No stories matched &ldquo;{query}&rdquo;. Try a place name, topic, or a word from a headline.
      </p>
    );
  }

  return (
    <section>
      <p className="mb-4 text-sm text-zinc-500">
        {feedTotal} {feedTotal === 1 ? "story" : "stories"} for &ldquo;{query}&rdquo;
      </p>
      <div className="card-grid">
        {stories.map((story) => (
          <StoryFeedCard key={story.slug} story={story} />
        ))}
      </div>
      {canLoadMore ? <LoadMoreButton pending={pending} onClick={() => void loadMore()} /> : null}
      {error ? (
        <p className="mt-2 text-center text-sm text-zinc-500">Couldn&apos;t load more results.</p>
      ) : null}
    </section>
  );
}