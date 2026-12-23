"use client";

import type { Story } from "@/lib/demo-data";
import {
  clusterDominantFactuality,
  clusterTopOwnerType,
  coverageLeanBuckets,
  coverageLocaleCounts,
  coverageStats,
  dominantLeanBucket,
  factualityDisplayLabel,
  type CoverageLeanBucket,
} from "@/lib/coverage";
import {
  coverageBarSpectrumCopy,
  PERSPECTIVE_META,
  spectrumCopy,
  spectrumOrder,
} from "@/lib/perspectives";
import { formatRelativeTimeEn } from "@/lib/relative-time";
import {
  FACTUAL_COVERAGE_COPY,
  isFactualCoverageStory,
  REPORTING_TONE_META,
  REPORTING_TONE_ORDER,
  reportingStats,
} from "@/lib/reporting-spectrum";
import { coverageSpectrumModeForStory } from "@/lib/story-topics";

type Props = {
  story: Story;
  density?: "default" | "compact" | "sidebar";
  hideHeading?: boolean;
  className?: string;
};

const LEAN_BUCKET_LABEL_EN: Record<CoverageLeanBucket, string> = {
  left: "Left",
  center: "Center",
  right: "Right",
};

function SidebarMetricRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-[13px] text-zinc-400">{label}</dt>
      <dd className="shrink-0 text-[13px] font-medium tabular-nums text-zinc-100">{value}</dd>
    </div>
  );
}

function StatRow({
  labelEn,
  labelBn,
  value,
  accent,
}: {
  labelEn: string;
  labelBn: string;
  value: number;
  accent?: string;
}) {
  return (
    <div>
      <dt className="text-[11px] text-zinc-500">
        <span className="font-bengali">{labelBn}</span>
        <span className="mt-0.5 block text-[10px] uppercase tracking-wide text-zinc-600">{labelEn}</span>
      </dt>
      <dd
        className="mt-1 text-2xl font-semibold tabular-nums text-zinc-100"
        style={accent ? { color: accent } : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

function CompactStatCard({
  labelBn,
  labelEn,
  value,
  accent,
}: {
  labelBn: string;
  labelEn: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-800/70 bg-zinc-950/25 px-3 py-2.5">
      <p
        className="text-xl font-semibold tabular-nums leading-none text-zinc-100"
        style={accent ? { color: accent } : undefined}
      >
        {value}
      </p>
      <p className="mt-2 text-[11px] leading-snug">
        <span className="font-bengali text-zinc-400">{labelBn}</span>
        <span className="mt-0.5 block text-[10px] leading-tight text-zinc-600">{labelEn}</span>
      </p>
    </div>
  );
}

export function StoryCoverageDetails({
  story,
  density = "default",
  hideHeading = false,
  className = "",
}: Props) {
  const stats = coverageStats(story);
  if (!stats) return null;

  const factual = isFactualCoverageStory(story);
  const spectrumMode = coverageSpectrumModeForStory(story);
  const reporting = spectrumMode === "reporting" ? reportingStats(story) : null;
  const dominantCopy = factual
    ? FACTUAL_COVERAGE_COPY
    : reporting
      ? REPORTING_TONE_META[reporting.dominantTone]
      : stats.dominantPerspective === "establishment" ||
          stats.dominantPerspective === "opposition" ||
          stats.dominantPerspective === "neutral"
        ? coverageBarSpectrumCopy(stats.dominantPerspective)
        : spectrumCopy(stats.dominantPerspective, "government");
  const dominantColor = factual
    ? FACTUAL_COVERAGE_COPY.textColor
    : reporting
      ? REPORTING_TONE_META[reporting.dominantTone].color
      : PERSPECTIVE_META[stats.dominantPerspective].color;
  const dominantPercent = factual ? 100 : reporting ? reporting.dominantPercent : stats.dominantPercent;
  const lastUpdated = formatRelativeTimeEn(stats.lastUpdatedIso);
  const perspectiveRows = factual
    ? []
    : reporting
    ? REPORTING_TONE_ORDER.filter((tone) => reporting.counts[tone] > 0).map((tone) => ({
        id: tone,
        labelEn: REPORTING_TONE_META[tone].labelEn,
        labelBn: REPORTING_TONE_META[tone].labelBn,
        count: reporting.counts[tone],
        color: REPORTING_TONE_META[tone].color,
      }))
    : spectrumOrder("government")
        .filter((perspective) => perspective !== "international" || stats.counts.international > 0)
        .map((perspective) => {
          const copy =
            perspective === "establishment" ||
            perspective === "opposition" ||
            perspective === "neutral"
              ? coverageBarSpectrumCopy(perspective)
              : spectrumCopy(perspective, "government");
          return {
            id: perspective,
            labelEn: copy.labelEn,
            labelBn: copy.labelBn,
            count: stats.counts[perspective],
            color: PERSPECTIVE_META[perspective].color,
          };
        });

  if (density === "sidebar") {
    const locale = coverageLocaleCounts(story);
    const lean = coverageLeanBuckets(story);
    const leanDominant = dominantLeanBucket(lean);
    const factuality = clusterDominantFactuality(story);
    const topOwnerType = clusterTopOwnerType(story);

    const leanRows =
      factual
        ? ([{ label: "Coverage type", value: FACTUAL_COVERAGE_COPY.labelEn }] as const)
        : spectrumMode === "reporting" && reporting
        ? ([
            {
              label: REPORTING_TONE_META.sensational_headline.labelEn,
              value: reporting.counts.sensational_headline,
            },
            {
              label: REPORTING_TONE_META.unverified_claim.labelEn,
              value: reporting.counts.unverified_claim,
            },
            { label: REPORTING_TONE_META.no_flags.labelEn, value: reporting.counts.no_flags },
            { label: REPORTING_TONE_META.opinion.labelEn, value: reporting.counts.opinion },
          ] as const)
        : ([
            { label: "Leaning left", value: lean.left },
            { label: "Leaning right", value: lean.right },
            { label: "Center", value: lean.center },
          ] as const);

    const biasLine = factual
      ? FACTUAL_COVERAGE_COPY.labelEn
      : spectrumMode === "reporting" && reporting
        ? `${reporting.dominantPercent}% ${REPORTING_TONE_META[reporting.dominantTone].labelEn}`
        : `${leanDominant.percent}% ${LEAN_BUCKET_LABEL_EN[leanDominant.bucket]}`;

    const factualityValue = factuality ? factualityDisplayLabel(factuality) : "—";
    const ownerTypeValue = topOwnerType ?? "—";

    return (
      <section
        className={`editorial-card p-4 ${className}`}
        aria-labelledby="story-coverage-details-sidebar-title"
      >
        <h2
          id="story-coverage-details-sidebar-title"
          className="text-sm font-semibold text-zinc-100"
        >
          Coverage details
        </h2>
        <dl className="mt-3">
          <SidebarMetricRow label="Total news sources" value={stats.total} />
          <SidebarMetricRow label="Local coverage" value={locale.local} />
          <SidebarMetricRow label="International coverage" value={locale.international} />
          {leanRows.map((row) => (
            <SidebarMetricRow key={row.label} label={row.label} value={row.value} />
          ))}
          <SidebarMetricRow label="Last updated" value={lastUpdated} />
          <SidebarMetricRow label="Bias distribution" value={biasLine} />
          <SidebarMetricRow label="Factuality" value={factualityValue} />
          <SidebarMetricRow label="Top owner type" value={ownerTypeValue} />
        </dl>
      </section>
    );
  }

  if (density === "compact") {
    return (
      <div className={className}>
        <div className="grid grid-cols-2 gap-2 border-t border-zinc-800/80 pt-4 sm:grid-cols-3 lg:grid-cols-5">
          <CompactStatCard labelBn="মোট উৎস" labelEn="Total sources" value={stats.total} />
          {perspectiveRows.map((row) => (
            <CompactStatCard
              key={row.id}
              labelBn={row.labelBn}
              labelEn={row.labelEn}
              value={row.count}
              accent={row.color}
            />
          ))}
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-zinc-800/80 pt-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div>
            <p className="text-[11px] text-zinc-500">
              <span className="font-bengali text-zinc-400">শেষ আপডেট</span>
              <span className="mt-0.5 block text-[10px] text-zinc-600">Last updated</span>
            </p>
            <p className="mt-1 text-sm font-medium text-zinc-200">{lastUpdated}</p>
          </div>
          <div className="sm:text-right">
            {factual ? (
              <>
                <p className="text-[11px] text-zinc-500">
                  <span className="font-bengali normal-case text-zinc-400">কভারেজের ধরন</span>
                  <span className="mt-0.5 block text-[10px] text-zinc-600">Coverage type</span>
                </p>
                <p className="mt-1 font-bengali text-sm font-medium text-zinc-200">
                  {FACTUAL_COVERAGE_COPY.labelBn}
                </p>
                <p className="mt-0.5 text-sm text-zinc-500">{FACTUAL_COVERAGE_COPY.labelEn}</p>
              </>
            ) : (
              <>
                <p className="text-[11px] text-zinc-500">
                  <span className="font-bengali normal-case text-zinc-400">প্রধান ঝুঁক</span>
                  <span className="mt-0.5 block text-[10px] text-zinc-600">Leading lean</span>
                </p>
                <p className="mt-1 text-sm leading-snug text-zinc-300">
                  <span style={{ color: dominantColor }} className="font-semibold tabular-nums">
                    {dominantPercent}%
                  </span>{" "}
                  {dominantCopy.labelEn}
                </p>
                <p className="mt-0.5 font-bengali text-sm text-zinc-500">{dominantCopy.labelBn}</p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      id="coverage-details"
      className={`scroll-mt-24 rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4 sm:p-5 ${className}`}
      aria-labelledby={hideHeading ? undefined : "coverage-details-heading"}
    >
      {!hideHeading ? (
        <h2
          id="coverage-details-heading"
          className="text-xs font-medium uppercase tracking-widest text-zinc-500"
        >
          <span className="font-bengali normal-case tracking-normal">কভারেজ বিস্তারিত</span> · Coverage
          details
        </h2>
      ) : null}

      <dl className={`grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5 ${hideHeading ? "" : "mt-4"}`}>
        <StatRow labelEn="Total news sources" labelBn="মোট উৎস" value={stats.total} />
        {perspectiveRows.map((row) => (
          <StatRow
            key={row.id}
            labelEn={row.labelEn}
            labelBn={row.labelBn}
            value={row.count}
            accent={row.color}
          />
        ))}
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-[11px] text-zinc-500">
            <span className="font-bengali">শেষ আপডেট</span>
            <span className="mt-0.5 block text-[10px] uppercase tracking-wide text-zinc-600">
              Last updated
            </span>
          </dt>
          <dd className="mt-1 text-lg font-semibold text-zinc-200">{lastUpdated}</dd>
        </div>
      </dl>

      <div className="mt-5 border-t border-zinc-800/80 pt-4">
        <p className="text-[11px] uppercase tracking-wide text-zinc-500">
          {reporting ? (
            "Reporting mix"
          ) : (
            <>
              <span className="font-bengali normal-case">পক্ষপাত বিন্যাস</span> · Bias distribution
            </>
          )}
        </p>
        {factual ? (
          <p className="mt-2 font-bengali text-2xl font-semibold text-zinc-50">
            {FACTUAL_COVERAGE_COPY.labelBn}
            <span className="mt-1 block text-base font-normal text-zinc-400">
              {FACTUAL_COVERAGE_COPY.labelEn}
            </span>
          </p>
        ) : (
          <>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-zinc-50">
              <span style={{ color: dominantColor }}>{dominantPercent}%</span>{" "}
              <span className="text-xl font-normal text-zinc-300">{dominantCopy.labelEn}</span>
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              {reporting
                ? `${dominantPercent}% of sources are ${dominantCopy.labelEn.toLowerCase()}`
                : `${dominantPercent}% of sources lean ${dominantCopy.labelEn.toLowerCase()}`}
              <span className="mt-0.5 block font-bengali text-zinc-500">
                {reporting
                  ? `${dominantPercent}% উৎস ${dominantCopy.labelBn}`
                  : `${dominantPercent}% উৎস ${dominantCopy.labelBn} দিকে ঝুঁকছে`}
              </span>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
