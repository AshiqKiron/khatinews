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
    <section className="profile-panel 2xl:col-span-2" aria-label="বেশি পড়া বিষয় ও যাদের নিয়ে পড়েছেন">
      <div className="grid gap-8 px-4 py-5 md:grid-cols-2">
        <div>
          <p className="mb-3 font-bengali text-xs text-zinc-500">বেশি পড়া বিষয়</p>
          <SubjectList rows={subjects} />
        </div>
        <div>
          <p className="mb-3 font-bengali text-xs text-zinc-500">যাদের নিয়ে পড়েছেন</p>
          <PeopleList rows={people} />
        </div>
      </div>
    </section>
  );
}