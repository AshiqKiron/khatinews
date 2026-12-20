"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import type { Story } from "@/lib/demo-data";
import { DEMO_STORIES } from "@/lib/demo-data";

const FALLBACK_HEADLINES = DEMO_STORIES.slice(0, 6).map((story) => ({
  slug: story.slug,
  title: story.titleBn,
}));

export function HeaderJustInTicker() {
  const [items, setItems] = useState(FALLBACK_HEADLINES);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/feed/top?limit=8&offset=0");
        if (!response.ok || cancelled) return;
        const payload = (await response.json()) as { stories?: Story[] };
        if (cancelled || !payload.stories?.length) return;
        setItems(
          payload.stories.map((story) => ({
            slug: story.slug,
            title: story.titleBn,
          })),
        );
      } catch {
        /* keep fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const doubled = [...items, ...items];

  return (
    <p className="just-in-ticker-track font-ui text-xs text-white/95 sm:text-sm">
      {doubled.map((item, index) => (
        <span key={`${item.slug}-${index}`} className="just-in-ticker-item">
          <Link href={`/story/${item.slug}`} className="text-inherit no-underline hover:text-accent">
            {item.title}
          </Link>
        </span>
      ))}
    </p>
  );
}