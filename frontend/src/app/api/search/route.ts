import { NextResponse } from "next/server";

import { readFeedPageQuery } from "@/lib/feed-page";
import { normalizeSiteSearchQuery } from "@/lib/site-search-query";
import { searchStories } from "@/lib/stories";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = normalizeSiteSearchQuery(url.searchParams.get("q"));
  if (!query) {
    return NextResponse.json({ error: "Query too short" }, { status: 400 });
  }
  const { limit, offset } = readFeedPageQuery(url.searchParams);
  const feed = await searchStories(query, limit, offset);
  return NextResponse.json(
    { stories: feed.stories, total: feed.total, fromApi: feed.fromApi, query: feed.query },
    { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } },
  );
}