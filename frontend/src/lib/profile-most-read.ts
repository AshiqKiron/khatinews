import { readStoryCache } from "@/lib/client-story-cache";
import type { FollowPerson } from "@/lib/follow-people";
import { BD_FOLLOW_PEOPLE } from "@/lib/follow-people";
import type { ReadingHistory, ReadingTopicId } from "@/lib/reading-history";
import { HOME_STORY_TOPICS, topicIdForStory } from "@/lib/story-topics";

export type MostReadSubjectRow = {
  topicId: ReadingTopicId;
  labelEn: string;
  labelBn: string;
  articleCount: number;
};

export type MostReadPeopleRow = {
  personId: string;
  labelEn: string;
  labelBn: string;
  articleCount: number;
};

const MAX_ROWS = 5;

function topicMetaForId(topicId: ReadingTopicId): { labelEn: string; labelBn: string } {
  const meta = HOME_STORY_TOPICS.find((row) => row.id === topicId);
  return meta
    ? { labelEn: meta.labelEn, labelBn: meta.labelBn }
    : { labelEn: "News", labelBn: "সংবাদ" };
}

function topicForStorySlug(history: ReadingHistory, slug: string): ReadingTopicId {
  const read = history.storyReads.find((row) => row.slug === slug);
  if (read?.topicId) return read.topicId;
  const cached = readStoryCache(slug);
  if (cached) return topicIdForStory(cached);
  return "news";
}

function storyTextChunks(slug: string, titleBn: string): string[] {
  const chunks: string[] = [];
  if (titleBn.trim()) chunks.push(titleBn);
  const cached = readStoryCache(slug);
  if (!cached) return chunks;
  if (cached.title?.trim()) chunks.push(cached.title);
  if (cached.titleBn?.trim()) chunks.push(cached.titleBn);
  for (const article of cached.articles) {
    if (article.headline?.trim()) chunks.push(article.headline);
    if (article.excerpt?.trim()) chunks.push(article.excerpt);
  }
  return chunks;
}

function personMentionedInChunks(chunks: string[], person: FollowPerson): boolean {
  const blob = chunks.join("\n");
  if (!blob.trim()) return false;
  if (person.nameBn && blob.includes(person.nameBn)) return true;
  const lower = blob.toLowerCase();
  if (lower.includes(person.nameEn.toLowerCase())) return true;
  const tokens = person.nameEn
    .replace(/\./g, "")
    .split(/\s+/)
    .filter((part) => part.length >= 4);
  return tokens.some((part) => lower.includes(part.toLowerCase()));
}

function peopleInStory(slug: string, titleBn: string): FollowPerson[] {
  const chunks = storyTextChunks(slug, titleBn);
  return BD_FOLLOW_PEOPLE.filter((person) => personMentionedInChunks(chunks, person));
}

export function computeMostReadSubjects(
  history: ReadingHistory,
  options?: { includeArticleClicks?: boolean },
): MostReadSubjectRow[] {
  const includeArticles = options?.includeArticleClicks ?? false;
  const counts = new Map<ReadingTopicId, number>();

  for (const read of history.storyReads) {
    const topicId = read.topicId ?? "news";
    counts.set(topicId, (counts.get(topicId) ?? 0) + 1);
  }

  if (includeArticles) {
    for (const click of history.articleClicks) {
      const topicId = topicForStorySlug(history, click.storySlug);
      counts.set(topicId, (counts.get(topicId) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([topicId, articleCount]) => {
      const labels = topicMetaForId(topicId);
      return { topicId, labelEn: labels.labelEn, labelBn: labels.labelBn, articleCount };
    })
    .sort((a, b) => b.articleCount - a.articleCount)
    .slice(0, MAX_ROWS);
}

export function computeMostReadPeople(
  history: ReadingHistory,
  options?: { includeArticleClicks?: boolean },
): MostReadPeopleRow[] {
  const includeArticles = options?.includeArticleClicks ?? false;
  const counts = new Map<string, number>();

  for (const read of history.storyReads) {
    for (const person of peopleInStory(read.slug, read.titleBn)) {
      counts.set(person.id, (counts.get(person.id) ?? 0) + 1);
    }
  }

  if (includeArticles) {
    for (const click of history.articleClicks) {
      const read = history.storyReads.find((row) => row.slug === click.storySlug);
      const titleBn = read?.titleBn ?? "";
      for (const person of peopleInStory(click.storySlug, titleBn)) {
        counts.set(person.id, (counts.get(person.id) ?? 0) + 1);
      }
    }
  }

  return [...counts.entries()]
    .map(([personId, articleCount]) => {
      const person = BD_FOLLOW_PEOPLE.find((row) => row.id === personId);
      if (!person) return null;
      return {
        personId,
        labelEn: person.nameEn,
        labelBn: person.nameBn,
        articleCount,
      };
    })
    .filter((row): row is MostReadPeopleRow => row !== null)
    .sort((a, b) => b.articleCount - a.articleCount)
    .slice(0, MAX_ROWS);
}

/** Illustrative slice for profile My News Bias most-read lists (Ground News–style counts). */
export function demoMostReadSubjects(): MostReadSubjectRow[] {
  return [
    { topicId: "politics", labelEn: "Politics", labelBn: "রাজনীতি", articleCount: 208 },
    { topicId: "world", labelEn: "World", labelBn: "বিশ্ব", articleCount: 164 },
    { topicId: "news", labelEn: "News", labelBn: "সংবাদ", articleCount: 102 },
    { topicId: "economy", labelEn: "Economy", labelBn: "অর্থনীতি", articleCount: 80 },
    { topicId: "crime", labelEn: "Crime", labelBn: "অপরাধ", articleCount: 68 },
  ];
}

export function demoMostReadPeople(): MostReadPeopleRow[] {
  return [
    {
      personId: "yunus",
      labelEn: "Dr. Muhammad Yunus",
      labelBn: "ড. মুহাম্মদ ইউনূস",
      articleCount: 31,
    },
    {
      personId: "sheikh-hasina",
      labelEn: "Sheikh Hasina",
      labelBn: "শেখ হাসিনা",
      articleCount: 22,
    },
    {
      personId: "tarique-rahman",
      labelEn: "Tarique Rahman",
      labelBn: "তারেক রহমান",
      articleCount: 14,
    },
    {
      personId: "khaleda-zia",
      labelEn: "Begum Khaleda Zia",
      labelBn: "বেগম খালেদা জিয়া",
      articleCount: 11,
    },
    {
      personId: "mahfuz-anam",
      labelEn: "Mahfuz Anam",
      labelBn: "মাহফুজ আনাম",
      articleCount: 7,
    },
  ];
}