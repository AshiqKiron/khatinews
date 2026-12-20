"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import {
  HOME_STORY_TOPICS,
  parseStoryTopicId,
  type StoryTopicId,
} from "@/lib/story-topics";

function topicSlug(labelEn: string): string {
  return labelEn.toLowerCase().replace(/\s+/g, "-");
}

export function HomeEditorialTopicNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onHome = pathname === "/";
  const activeTopic: StoryTopicId = onHome
    ? (parseStoryTopicId(searchParams.get("topic")) ?? "all")
    : "all";

  const navTopics = HOME_STORY_TOPICS.slice(0, 7);

  return (
    <nav
      className="horizontal-scroll-pad hidden border-t border-zinc-200 sm:block dark:border-neutral-700"
      aria-label="Story topics"
    >
      <ul className="site-shell flex items-center justify-center gap-x-8 gap-y-2 py-3 text-sm">
        <li>
          <Link
            href="/"
            className={`editorial-topic-link ${activeTopic === "all" ? "editorial-topic-link-active" : ""}`}
          >
            All stories
          </Link>
        </li>
        {navTopics.map((topic) => {
          const active = activeTopic === topic.id;
          return (
            <li key={topic.id} className="shrink-0">
              <Link
                href={`/?topic=${topic.id}`}
                className={`editorial-topic-link ${active ? "editorial-topic-link-active" : ""}`}
              >
                {topic.labelEn}
              </Link>
              <span className="sr-only"> ({topicSlug(topic.labelEn)})</span>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}