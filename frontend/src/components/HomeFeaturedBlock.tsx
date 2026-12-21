import Link from "next/link";

import { ArticleImage } from "@/components/ArticleImage";
import { SpectrumBar } from "@/components/SpectrumBar";
import { resolveStoryLeadImageUrl } from "@/lib/article-image-url";
import type { Story } from "@/lib/demo-data";
import { formatStoryHeroDateEn, storyDisplayIso } from "@/lib/story-card-date";
import { storyPath } from "@/lib/story-share";
import { topicMetaForStory } from "@/lib/story-topics";

type Props = {
  featured: Story;
};

function heroParagraphs(story: Story): string[] {
  if (story.summaryBullets?.length) {
    return story.summaryBullets.slice(0, 3);
  }
  const text = story.summaryBn?.trim();
  if (!text) return [];
  const chunks = text.split(/(?<=[।.!?])\s+/).filter(Boolean);
  if (chunks.length >= 2) return chunks.slice(0, 3);
  return [text];
}

function topicSlug(labelEn: string): string {
  return labelEn.toLowerCase().replace(/\s+/g, "-");
}

export function HomeFeaturedBlock({ featured }: Props) {
  const leadImage = resolveStoryLeadImageUrl(featured);
  const topic = topicMetaForStory(featured);
  const displayIso = storyDisplayIso(featured);
  const paragraphs = heroParagraphs(featured);

  return (
    <section className="home-hero editorial-rule-b pb-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start lg:gap-12">
        <Link href={storyPath(featured.slug)} className="group block min-w-0">
          <ArticleImage
            src={leadImage}
            alt=""
            className="aspect-square w-full max-h-[28rem] object-cover transition group-hover:opacity-[0.97] lg:max-h-none"
          />
        </Link>

        <article className="flex min-w-0 flex-col">
          <h2 className="story-title-bn text-2xl leading-tight text-zinc-900 sm:text-3xl lg:text-[2rem] dark:text-zinc-50">
            <Link
              href={storyPath(featured.slug)}
              className="text-inherit no-underline hover:text-accent dark:hover:text-inherit"
            >
              {featured.titleBn}
            </Link>
          </h2>

          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-zinc-600 sm:text-sm dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="h-4 w-4 opacity-70" />
              <time dateTime={displayIso}>{formatStoryHeroDateEn(displayIso)}</time>
            </span>
            <span className="text-zinc-400">·</span>
            <span className="text-zinc-500">{topicSlug(topic.labelEn)}</span>
          </p>

          <div className="mt-5 space-y-4 font-bengali text-base leading-relaxed text-zinc-700 dark:text-zinc-300">
            {paragraphs.length > 0 ? (
              paragraphs.map((line) => <p key={line.slice(0, 48)}>{line}</p>)
            ) : (
              <p className="text-zinc-500">
                {featured.articles.length} outlets are covering this story.
              </p>
            )}
          </div>

          <div className="mt-8 border-t border-zinc-200 pt-5 dark:border-neutral-700">
            <SpectrumBar story={featured} variant="labeled" className="w-full" />
          </div>
        </article>
      </div>
    </section>
  );
}

function CalendarIcon(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={props.className} aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 11h18" strokeLinecap="round" />
    </svg>
  );
}
