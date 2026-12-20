import { storyPublishedIso } from "@/lib/coverage";
import type { Story } from "@/lib/demo-data";

export function storyDisplayIso(story: Story): string {
  return storyPublishedIso(story) || story.updatedAt;
}

export function formatStoryCardDateEn(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatStoryHeroDateEn(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}