import Link from "next/link";

import { ArticleImage } from "@/components/ArticleImage";
import { headlineEdits } from "@/lib/first-headline";
import { BlindspotBanner } from "@/components/BlindspotBanner";
import { resolveStoryLeadImageUrl } from "@/lib/article-image-url";
import { type BlindspotAxisPerspective } from "@/lib/blindspot";
import { CoverageBar } from "@/components/CoverageBar";
import { SpectrumBar } from "@/components/SpectrumBar";
import { WalkbackPin } from "@/components/WalkbackPin";
import { StoryFollowButton } from "@/components/StoryFollowButton";
import { StoryPartialityTeaser } from "@/components/StoryPartialityTeaser";
import type { Story } from "@/lib/demo-data";
import { hasBengaliScript, storySubtitle } from "@/lib/mixed-script-text";
import { coverageSpectrumModeForStory, topicMetaForStory } from "@/lib/story-topics";
import { latestRemovalLineEn } from "@/lib/taken-down";
import { formatStoryCardDateEn, storyDisplayIso } from "@/lib/story-card-date";
import { walkbackForStory } from "@/lib/walkback-line";

type StoryFeedCardVariant = "default" | "home";

type Props = {
  story: Story;
  variant?: StoryFeedCardVariant;
  isPro?: boolean;
  proKnown?: boolean;
  followed?: boolean;
  onToggleFollow?: (slug: string) => void;
};

function blindspotAxis(story: Story): BlindspotAxisPerspective | null {
  if (!story.isBlindspot || !story.blindspotPerspective) return null;
  if (
    story.blindspotPerspective === "establishment" ||
    story.blindspotPerspective === "opposition"
  ) {
    return story.blindspotPerspective;
  }
  return null;
}

function topicSlug(labelEn: string): string {
  return labelEn.toLowerCase().replace(/\s+/g, "-");
}

export function StoryFeedCard({
  story,
  variant = "default",
  isPro = false,
  proKnown = false,
  followed = false,
  onToggleFollow,
}: Props) {
  const axis = coverageSpectrumModeForStory(story) === "government" ? blindspotAxis(story) : null;
  const leadImage = resolveStoryLeadImageUrl(story);
  const topic = topicMetaForStory(story);
  const showFollow = Boolean(proKnown && isPro && onToggleFollow);
  const isHome = variant === "home";
  const sourceCount = story.articles.length;
  const subtitle = storySubtitle(story.title, story.titleBn);
  const firstEdit = headlineEdits(story.articles)[0];
  const walkback = walkbackForStory(story);
  const removedLine = latestRemovalLineEn(story.articles);

  if (isHome) {
    const displayIso = storyDisplayIso(story);
    return (
      <article className="group home-editorial-card flex h-full flex-col">
        <Link href={`/story/${story.slug}`} className="block">
          <ArticleImage
            src={leadImage}
            alt=""
            className="aspect-[16/10] w-full object-cover transition group-hover:opacity-95"
          />
        </Link>
        <div className="flex flex-1 flex-col space-y-3 pt-4">
          <p className="flex items-center justify-between gap-2 font-ui text-[11px] text-zinc-500 sm:text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <CalendarGlyph className="h-3.5 w-3.5 shrink-0 opacity-70" />
              <time dateTime={displayIso} className="truncate">
                {formatStoryCardDateEn(displayIso)}
              </time>
            </span>
            <span className="shrink-0 text-zinc-400">{topicSlug(topic.labelEn)}</span>
          </p>
          {removedLine ? (
            <p className="text-xs font-medium text-amber-800 dark:text-amber-100">
              <span className="font-bengali">সরিয়ে নেওয়া</span> · {removedLine}
            </p>
          ) : null}
          {walkback ? (
            <WalkbackPin sentence={walkback.sentence} sourceName={null} compact />
          ) : null}
          <h2
            lang={hasBengaliScript(story.titleBn) ? "bn" : "en"}
            className="story-title-bn text-lg leading-snug text-zinc-900 group-hover:text-accent dark:text-zinc-50 dark:group-hover:text-inherit sm:text-xl"
          >
            <Link href={`/story/${story.slug}`} className="text-inherit no-underline">
              {story.titleBn}
            </Link>
          </h2>
          {showFollow ? (
            <StoryFollowButton
              slug={story.slug}
              titleBn={story.titleBn}
              isPro={isPro}
              proKnown={proKnown}
              followed={followed}
              onToggleFollow={onToggleFollow!}
              compact
            />
          ) : null}
          <div className="mt-auto pt-3">
            <SpectrumBar story={story} variant="labeled" className="w-full" />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group editorial-card shadow-lg shadow-black/10">
      <Link href={`/story/${story.slug}`} className="block">
        <ArticleImage
          src={leadImage}
          alt=""
          className="aspect-[2/1] w-full rounded-t-lg object-cover transition group-hover:opacity-95"
        />
      </Link>
      <div className="p-5">
      {walkback ? (
        <WalkbackPin sentence={walkback.sentence} sourceName={null} compact />
      ) : null}
      <div
        className={`flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3 ${walkback ? "mt-2" : ""}`}
      >
        <p className="min-w-0 text-xs font-medium uppercase tracking-widest text-zinc-500">
          <span className="font-bengali normal-case">{topic.labelBn}</span> · {topic.labelEn} ·{" "}
          {sourceCount} {sourceCount === 1 ? "source" : "sources"} · {sourceCount} উৎস
        </p>
        {showFollow ? (
          <StoryFollowButton
            slug={story.slug}
            titleBn={story.titleBn}
            isPro={isPro}
            proKnown={proKnown}
            followed={followed}
            onToggleFollow={onToggleFollow!}
            compact
          />
        ) : null}
      </div>
      {removedLine ? (
        <p className="mt-3 text-sm font-medium leading-snug text-amber-800 dark:text-amber-100">
          <span className="font-bengali font-semibold">সরিয়ে নেওয়া হয়েছে</span>
          <span className="text-amber-900/80 dark:text-amber-100/75"> · {removedLine}</span>
        </p>
      ) : null}
      <h2
        lang={hasBengaliScript(story.titleBn) ? "bn" : "en"}
        className="story-title-bn mt-2 text-lg leading-snug text-zinc-50 group-hover:text-white sm:text-xl"
      >
        <Link href={`/story/${story.slug}`} className="text-inherit no-underline">
          {story.titleBn}
        </Link>
      </h2>
      {firstEdit ? (
        <div className="mt-2 rounded-lg border border-rose-300/70 bg-rose-50 px-2.5 py-2 dark:border-rose-400/25 dark:bg-rose-500/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-800 dark:text-rose-200">
            <span className="font-bengali normal-case tracking-normal">প্রথম শিরোনাম</span>
            {firstEdit.clock ? <span className="font-bengali normal-case"> · {firstEdit.clock.bn}</span> : null}
            <span className="font-bengali normal-case">
              {" "}
              · {firstEdit.correctionNoted ? "সংশোধনী আছে" : "সংশোধনী নেই"}
            </span>
          </p>
          <p className="story-title-bn mt-1 line-clamp-2 text-sm leading-snug text-rose-950 dark:text-rose-50">
            {firstEdit.originalHeadline}
          </p>
          <p className="story-title-bn line-clamp-2 text-sm leading-snug text-zinc-600 dark:text-zinc-400">
            {firstEdit.currentHeadline}
          </p>
        </div>
      ) : null}
      {subtitle ? (
        <p className="mt-1 line-clamp-1 text-sm text-zinc-500">{subtitle}</p>
      ) : null}
      {story.summaryBullets && story.summaryBullets.length > 0 ? (
        <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-zinc-400 marker:text-zinc-600 line-clamp-[4]">
          {story.summaryBullets.map((bullet) => (
            <li key={bullet.slice(0, 40)} className="line-clamp-1">
              {bullet}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-zinc-400 line-clamp-2">{story.summaryBn}</p>
      )}
      <div className="relative z-10 mt-4 overflow-visible">
        <CoverageBar story={story} compact />
      </div>
      {axis ? (
        <div className="relative z-10 mt-3">
          <BlindspotBanner perspective={axis} compact />
        </div>
      ) : null}
      <div className="relative z-10">
        <StoryPartialityTeaser story={story} />
      </div>
      </div>
    </article>
  );
}

function CalendarGlyph(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={props.className} aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 11h18" strokeLinecap="round" />
    </svg>
  );
}
