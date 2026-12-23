import { FactualityDistributionSection } from "@/components/profile/FactualityDistributionSection";
import { ProfileOwnershipPanel } from "@/components/profile/ProfileOwnershipPanel";
import { YouVsPressThisWeek } from "@/components/profile/YouVsPressThisWeek";
import { formatIntegerBn } from "@/lib/bn-numerals";
import type { LocalSpectrumStats, MediaOwnershipBreakdown } from "@/lib/reading-history";

type Props = {
  stats: LocalSpectrumStats;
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
      label: "বাম",
      pct: stats.leftPct,
      className: "bg-[#8b3a3a] text-white",
    },
    {
      key: "center" as const,
      label: "কেন্দ্র",
      pct: stats.centerPct,
      className: "profile-bias-neutral",
    },
    {
      key: "right" as const,
      label: "ডান",
      pct: stats.rightPct,
      className: "bg-[#3d5a80] text-white",
    },
  ].filter((segment) => segment.pct > 0);

  if (segments.length === 0) {
    return (
      <p className="font-bengali rounded-lg border border-dashed border-zinc-300 px-4 py-5 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        বাম–কেন্দ্র–ডান মিশ্রণ দেখতে khatinews.com-এ কয়েকটি খবর খুলুন।
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg">
      <div className="font-bengali flex min-h-11 w-full text-xs font-semibold tabular-nums sm:text-sm">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={`flex min-w-0 items-center justify-center px-1 py-2 text-center sm:px-2 ${segment.className}`}
            style={{ flex: `${Math.max(segment.pct, 8)} 1 0%` }}
          >
            {segment.label} {formatIntegerBn(segment.pct)}%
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
      text: `${formatIntegerBn(stats.leftStories)}টি খবর বামে ঝুঁকেছে।`,
    });
  }
  if (stats.centerStories > 0) {
    lines.push({
      key: "center",
      text: `${formatIntegerBn(stats.centerStories)}টি খবর ভারসাম্যপূর্ণ ছিল।`,
    });
  }
  if (stats.rightStories > 0) {
    lines.push({
      key: "right",
      text: `${formatIntegerBn(stats.rightStories)}টি খবর ডানে ঝুঁকেছে।`,
    });
  }
  return lines;
}

export function ProfileLocalSpectrumSection({
  stats,
  ownershipBreakdown,
  articleClicksEnabled,
  historyVersion,
  showOwnership = true,
}: Props) {
  const bullets = spectrumBullets(stats);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {stats.storyCount > 0 ? (
          <p className="font-bengali text-[11px] font-semibold text-zinc-500">আপনি</p>
        ) : null}
        <LocalSpectrumBar stats={stats} />
      </div>

      <YouVsPressThisWeek you={stats} historyVersion={historyVersion} />

      {bullets.length > 0 ? (
        <ul className="font-bengali space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300">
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
    </div>
  );
}