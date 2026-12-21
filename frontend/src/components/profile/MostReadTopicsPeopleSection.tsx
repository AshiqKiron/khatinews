"use client";

import Link from "next/link";
import { useMemo } from "react";

import {
  computeMostReadPeople,
  computeMostReadSubjects,
  demoMostReadPeople,
  demoMostReadSubjects,
  type MostReadPeopleRow,
  type MostReadSubjectRow,
} from "@/lib/profile-most-read";
import { readReadingHistory } from "@/lib/reading-history";

type Props = {
  demo: boolean;
  historyVersion?: number;
  includeArticleClicks?: boolean;
};

function formatArticleCount(count: number): string {
  if (count === 1) return "1 Article";
  return `${count} Articles`;
}

function SubjectList({ rows }: { rows: MostReadSubjectRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="font-bengali text-sm text-zinc-600 dark:text-zinc-500">
        খবরের বিষয় দেখতে স্টোরি পেজ খুলুন।
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {rows.map((row) => (
        <li key={row.topicId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <Link
            href={`/?topic=${row.topicId}`}
            className="min-w-0 text-sm font-medium text-zinc-900 hover:text-accent dark:text-zinc-100"
          >
            <span className="font-bengali">{row.labelBn}</span>
            <span className="mt-0.5 block text-xs font-normal text-zinc-500">{row.labelEn}</span>
          </Link>
          <span className="shrink-0 text-sm tabular-nums text-zinc-600 dark:text-zinc-400">
            {formatArticleCount(row.articleCount)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function PeopleList({ rows }: { rows: MostReadPeopleRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="font-bengali text-sm text-zinc-600 dark:text-zinc-500">
        শিরোনামে যেসব নাম আসে সেগুলো এখানে দেখা যাবে।
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {rows.map((row) => (
        <li key={row.personId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0">
            <p className="font-bengali text-sm font-medium text-zinc-900 dark:text-zinc-100">{row.labelBn}</p>
            <p className="text-xs text-zinc-500">{row.labelEn}</p>
          </div>
          <span className="shrink-0 text-sm tabular-nums text-zinc-600 dark:text-zinc-400">
            {formatArticleCount(row.articleCount)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TopicsPeopleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
      />
    </svg>
  );
}

export function MostReadTopicsPeopleSection({
  demo,
  historyVersion = 0,
  includeArticleClicks = false,
}: Props) {
  const { subjects, people } = useMemo(() => {
    void historyVersion;
    if (demo) {
      return {
        subjects: demoMostReadSubjects(),
        people: demoMostReadPeople(),
      };
    }
    const history = readReadingHistory();
    return {
      subjects: computeMostReadSubjects(history, { includeArticleClicks }),
      people: computeMostReadPeople(history, { includeArticleClicks }),
    };
  }, [demo, historyVersion, includeArticleClicks]);

  return (
    <section
      className="profile-panel 2xl:col-span-2"
      aria-label="Most read topics and people"
    >
      <div className="profile-panel__header flex items-center gap-2.5 px-4 py-3">
        <TopicsPeopleIcon className="h-5 w-5 text-zinc-800 dark:text-zinc-100" />
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Most read topics &amp; people
          </h2>
          <p className="font-bengali text-xs text-zinc-500">সবচেয়ে বেশি পড়া বিষয় ও ব্যক্তি</p>
        </div>
      </div>
      <div className="grid gap-8 px-4 py-5 md:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Most read subjects</h3>
          <p className="font-bengali text-xs text-zinc-500">বেশি পড়া বিষয়</p>
          <SubjectList rows={subjects} />
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">People you read about</h3>
          <p className="font-bengali text-xs text-zinc-500">যাদের নিয়ে পড়েছেন</p>
          <PeopleList rows={people} />
        </div>
      </div>
    </section>
  );
}