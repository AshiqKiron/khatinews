type Props = {
  sentence: string;
  sourceName: string | null;
  /** Feed cards keep the label short so the sentence stays the first line. */
  compact?: boolean;
};

/** The buried walk-back, pinned above the headline. */
export function WalkbackPin({ sentence, sourceName, compact = false }: Props) {
  const line = sentence.trim();
  if (!line) return null;

  if (compact) {
    return (
      <div className="min-w-0">
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="font-bengali">শিরোনামের নিচের বাক্য</span>
        </p>
        <p
          lang="bn"
          className="story-title-bn mt-1 text-sm leading-relaxed text-zinc-800 line-clamp-3 dark:text-zinc-200"
        >
          {line}
        </p>
      </div>
    );
  }

  return (
    <section
      className="rounded-xl border border-zinc-200/90 bg-zinc-50/80 px-4 py-3.5 dark:border-zinc-600/40 dark:bg-zinc-900/40"
      aria-label="The line under the headline"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        <span className="font-bengali normal-case tracking-normal text-sm font-semibold">
          শিরোনামের নিচের বাক্য
        </span>
        <span className="text-zinc-500/90 dark:text-zinc-400/90"> · The line under the headline</span>
      </p>
      <p lang="bn" className="story-title-bn mt-2 text-lg leading-relaxed text-zinc-800 dark:text-zinc-100 sm:text-xl">
        {line}
      </p>
      {sourceName ? (
        <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{sourceName}</p>
      ) : null}
    </section>
  );
}
