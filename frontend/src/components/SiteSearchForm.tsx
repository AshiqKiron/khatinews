"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { SITE_SEARCH_MIN_CHARS, normalizeSiteSearchQuery } from "@/lib/site-search-query";

type Props = {
  initialQuery?: string;
  autoFocus?: boolean;
  compact?: boolean;
};

export function SiteSearchForm({ initialQuery = "", autoFocus = false, compact = false }: Props) {
  const router = useRouter();
  const inputId = useId();
  const [value, setValue] = useState(initialQuery);
  const [hint, setHint] = useState(false);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const query = normalizeSiteSearchQuery(value);
    if (!query) {
      setHint(true);
      return;
    }
    setHint(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <form onSubmit={onSubmit} className={compact ? "w-full max-w-md" : "w-full max-w-2xl"} role="search">
      <label htmlFor={inputId} className="sr-only">
        Search stories and headlines
      </label>
      <div
        className={
          compact
            ? "flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-ink-900/50 px-2 py-1"
            : "flex flex-col gap-2 sm:flex-row sm:items-stretch"
        }
      >
        <input
          id={inputId}
          name="q"
          type="search"
          autoComplete="off"
          autoFocus={autoFocus}
          enterKeyHint="search"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (hint) setHint(false);
          }}
          placeholder="খুঁজুন — Dhaka, load shedding, বিদেশি…"
          className={
            compact
              ? "min-w-0 flex-1 border-0 bg-transparent px-1 py-1.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
              : "w-full rounded-xl border border-zinc-800 bg-ink-900/80 px-4 py-3 text-base text-zinc-100 outline-none ring-accent/40 placeholder:text-zinc-500 focus:ring-2"
          }
        />
        <button
          type="submit"
          className={
            compact
              ? "shrink-0 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-ink-950"
              : "shrink-0 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-ink-950 transition-opacity hover:opacity-90 sm:min-w-[7rem]"
          }
        >
          Search
        </button>
      </div>
      {hint ? (
        <p className="mt-2 text-sm text-zinc-500">
          Type at least {SITE_SEARCH_MIN_CHARS} characters to search.
        </p>
      ) : null}
    </form>
  );
}