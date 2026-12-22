import { FactualityDistributionSection } from "@/components/profile/FactualityDistributionSection";
import { ProfileOwnershipPanel } from "@/components/profile/ProfileOwnershipPanel";
import { YouVsPressThisWeek } from "@/components/profile/YouVsPressThisWeek";
import type { LocalSpectrumStats, MediaOwnershipBreakdown } from "@/lib/reading-history";

type Props = {
  displayName: string;
  stats: LocalSpectrumStats;
  showArticleCount: boolean;
  ownershipBreakdown: MediaOwnershipBreakdown;
  articleClicksEnabled: boolean;
  historyVersion: number;
  /** False when the chart grid already shows `NewsOwnershipBreakdown`. */
  showOwnership?: boolean;
};

function LocalSpectrumBar({ stats }: { stats: LocalSpectrumStats }) {
  const segments = [
    {
      key: "left" as const,
      label: "L",
      pct: stats.leftPct,
      className: "bg-[#8b3a3a] text-white",
    },
    {
      key: "center" as const,
      label: "C",
      pct: stats.centerPct,
      className: "profile-bias-neutral",
    },
    {
      key: "right" as const,
      label: "R",
      pct: stats.rightPct,
      className: "bg-[#3d5a80] text-white",
    },
  ].filter((segment) => segment.pct > 0);

  if (segments.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-5 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        Open a few stories on khatinews.com to see your left–center–right mix.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg">
      <div className="flex min-h-11 w-full text-xs font-semibold tabular-nums sm:text-sm">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={`flex min-w-0 items-center justify-center px-1 py-2 text-center sm:px-2 ${segment.className}`}
            style={{ flex: `${Math.max(segment.pct, 8)} 1 0%` }}
          >
            {segment.label} {segment.pct}%
          </div>
        ))}
      </div>
    </div>
  );
}

function spectrumBullets(stats: LocalSpectrumStats): { key: string; text: string }[] {
  const lines: { key: string; text: string }[] = [];
  if (stats.leftStories > 0) {
    lines.push({
      key: "left",
      text: `${stats.leftStories} of the stories you read lean left.`,
    });
  }
  if (stats.centerStories > 0) {
    lines.push({
      key: "center",
      text: `${stats.centerStories} of the stories you read were balanced.`,
    });
  }
  if (stats.rightStories > 0) {
    lines.push({
      key: "right",
      text: `${stats.rightStories} of the stories you read lean right.`,
    });
  }
  return lines;
}

export function ProfileLocalSpectrumSection({
  displayName,
  stats,
  showArticleCount,
  ownershipBreakdown,
  articleClicksEnabled,
  historyVersion,
  showOwnership = true,
}: Props) {
  const bullets = spectrumBullets(stats);
  const storyLabel = stats.storyCount === 1 ? "Story" : "Stories";
  const articleLabel = stats.articleCount === 1 ? "Article" : "Articles";

  return (
    <section className="space-y-4" aria-labelledby="local-spectrum-heading">
      <h2 id="local-spectrum-heading" className="sr-only">
        Local reading spectrum
      </h2>
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-50 sm:text-3xl">
          {displayName}
        </h1>
        <p className="text-sm tabular-nums text-zinc-600 dark:text-zinc-400">
          {stats.storyCount} {storyLabel}
          {showArticleCount && stats.articleCount > 0 ? (
            <>
              <span aria-hidden> · </span>
              {stats.articleCount} {articleLabel}
            </>
          ) : null}
        </p>
      </div>

      <div className="space-y-2">
        {stats.storyCount > 0 ? (
          <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">You</p>
        ) : null}
        <LocalSpectrumBar stats={stats} />
      </div>

      <YouVsPressThisWeek you={stats} historyVersion={historyVersion} />

      {bullets.length > 0 ? (
        <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300">
          {bullets.map((line) => (
            <li key={line.key} className="flex gap-2">
              <span aria-hidden className="text-zinc-400">
                •
              </span>
              <span>{line.text}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {showOwnership ? (
        <div className="border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <ProfileOwnershipPanel
            breakdown={ownershipBreakdown}
            articleClicksEnabled={articleClicksEnabled}
            variant="inline"
          />
        </div>
      ) : null}

      <div className="border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <FactualityDistributionSection
          historyVersion={historyVersion}
          includeArticleClicks={articleClicksEnabled}
          variant="inline"
        />
      </div>
    </section>
  );
}