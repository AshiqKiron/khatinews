import { BlindspotReadingInsight } from "@/components/profile/BlindspotReadingInsight";
import type { MyNewsBiasStats } from "@/lib/reading-history";

type Props = {
  stats: MyNewsBiasStats;
  historyVersion: number;
  trackArticles: boolean;
};

function BiasBar({ stats }: { stats: MyNewsBiasStats }) {
  const segments = [
    { key: "right" as const, label: "সরকারের পক্ষে", pct: stats.rightPct, className: "bg-[#3d5a80] text-white" },
    { key: "center" as const, label: "নিরপেক্ষ", pct: stats.centerPct, className: "profile-bias-neutral" },
    { key: "left" as const, label: "সরকারের বিপক্ষে", pct: stats.leftPct, className: "bg-[#8b3a3a] text-white" },
  ].filter((segment) => segment.pct > 0);

  if (segments.length === 0) {
    return (
      <p className="font-bengali rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        বায়াসের ভাগ দেখতে khatinews.com-এ কয়েকটি রাজনৈতিক খবর পড়ুন।
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg">
      <div className="flex min-h-11 w-full text-[11px] font-semibold tabular-nums leading-tight sm:text-xs">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={`font-bengali flex min-w-0 items-center justify-center px-1 py-2 text-center sm:px-1.5 ${segment.className}`}
            style={{ flex: `${Math.max(segment.pct, 8)} 1 0%` }}
          >
            {segment.label} {segment.pct}%
          </div>
        ))}
      </div>
    </div>
  );
}

function BreakdownList({ stats, trackArticles }: { stats: MyNewsBiasStats; trackArticles: boolean }) {
  const lines: { key: string; count: number; textBn: string }[] = [];

  if (stats.leftStories > 0) {
    lines.push({
      key: "left-stories",
      count: stats.leftStories,
      textBn: "টি রাজনৈতিক খবর সরকারের বিপক্ষে।",
    });
  }
  if (stats.rightStories > 0) {
    lines.push({
      key: "right-stories",
      count: stats.rightStories,
      textBn: "টি রাজনৈতিক খবর সরকারের পক্ষে।",
    });
  }

  if (trackArticles && stats.articleCount > 0) {
    if (stats.leftArticles > 0) {
      lines.push({
        key: "left-articles",
        count: stats.leftArticles,
        textBn: "টি সরকারের বিপক্ষে আউটলেট লিংক খুলেছেন।",
      });
    }
    if (stats.rightArticles > 0) {
      lines.push({
        key: "right-articles",
        count: stats.rightArticles,
        textBn: "টি সরকারের পক্ষে আউটলেট লিংক খুলেছেন।",
      });
    }
  }

  if (lines.length === 0) {
    return (
      <p className="font-bengali text-sm text-zinc-500">এই তালিকা পূরণ করতে রাজনৈতিক স্টোরি পেজ খুলুন।</p>
    );
  }

  return (
    <ul className="space-y-2 font-bengali text-sm text-zinc-700 dark:text-zinc-300">
      {lines.map((line) => (
        <li key={line.key}>
          <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">{line.count}</span>{" "}
          {line.textBn}
        </li>
      ))}
    </ul>
  );
}

export function ProfilePoliticalBiasSection({ stats, historyVersion, trackArticles }: Props) {
  return (
    <section className="space-y-4" aria-labelledby="political-bias-heading">
      <header className="space-y-1">
        <h2
          id="political-bias-heading"
          className="font-bengali text-base font-semibold text-zinc-900 dark:text-zinc-50 sm:text-lg"
        >
          রাজনৈতিক বায়াস
        </h2>
        <p className="font-bengali text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          এই ডিভাইসে খুলে পড়া রাজনৈতিক খবর — সরকারের পক্ষে, নিরপেক্ষ ও বিপক্ষে কতটা কভারেজ দেখেছেন।
        </p>
      </header>

      <BiasBar stats={stats} />
      <BlindspotReadingInsight historyVersion={historyVersion} />
      <BreakdownList stats={stats} trackArticles={trackArticles} />
    </section>
  );
}