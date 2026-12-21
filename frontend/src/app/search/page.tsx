import { Suspense } from "react";

import { ApiDegradedBanner } from "@/components/ApiDegradedBanner";
import { SearchResultsSection } from "@/components/SearchResultsSection";
import { SiteSearchForm } from "@/components/SiteSearchForm";
import { normalizeSiteSearchQuery, SITE_SEARCH_MIN_CHARS } from "@/lib/site-search-query";
import { searchStories } from "@/lib/stories";
import { FEED_PAGE_SIZE } from "@/lib/subscription-features";

export const metadata = {
  title: "Search",
  description: "Search khatinews story clusters and headlines across Bangladesh outlets.",
};

type Props = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: Props) {
  const { q: rawQuery } = await searchParams;
  const trimmed = (rawQuery ?? "").trim();
  const query = normalizeSiteSearchQuery(rawQuery);
  const feed = query ? await searchStories(query, FEED_PAGE_SIZE, 0) : null;

  return (
    <div className="space-y-8 pb-4">
      <header className="space-y-4">
        <h1 className="page-title">Search</h1>
        <p className="text-zinc-400">
          Find the same story across Prothom Alo, The Daily Star, BBC Bangla, and other outlets.
        </p>
        <Suspense fallback={null}>
          <SiteSearchForm initialQuery={trimmed} autoFocus />
        </Suspense>
        {trimmed && !query ? (
          <p className="text-sm text-zinc-500">
            Type at least {SITE_SEARCH_MIN_CHARS} characters to search.
          </p>
        ) : null}
        {feed && !feed.fromApi ? (
          <ApiDegradedBanner compact />
        ) : null}
      </header>

      {feed && query ? (
        <SearchResultsSection query={query} initialStories={feed.stories} total={feed.total} />
      ) : null}
    </div>
  );
}