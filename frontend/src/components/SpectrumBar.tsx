"use client";

import { useState } from "react";

import type { Story } from "@/lib/demo-data";
import {
  editorialSpectrumSegmentsForStory,
  formatCoveragePercent,
  formatCoveragePercentBn,
  type EditorialSpectrumSegment,
} from "@/lib/story-coverage-segments";

type Variant = "labeled" | "strip";

type Props = {
  story: Story;
  variant: Variant;
  className?: string;
};

function segmentAriaLabel(segment: EditorialSpectrumSegment, total: number): string {
  return `${segment.labelEn} ${formatCoveragePercent(segment.count, total)}`;
}

function labeledSegmentText(segment: EditorialSpectrumSegment, total: number): string {
  const pct = formatCoveragePercentBn(segment.count, total);
  if (segment.width >= 22) {
    return `${segment.shortLabelBn} ${pct}`;
  }
  return pct;
}

function segmentStyle(segment: EditorialSpectrumSegment) {
  return {
    flexBasis: `${segment.width}%`,
    flexGrow: segment.width,
    flexShrink: 0,
    backgroundColor: segment.fill,
    color: segment.textColor,
  } as const;
}

export function SpectrumBar({ story, variant, className = "" }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const total = story.articles.length || 1;
  const segments = editorialSpectrumSegmentsForStory(story);
  const visible = segments.filter((segment) => segment.width > 0);
  const active = segments.find((segment) => segment.id === activeId) ?? null;

  const barLabel = visible.map((segment) => segmentAriaLabel(segment, total)).join(", ");

  if (visible.length === 0) {
    return null;
  }

  return (
    <div className={`relative min-w-0 ${className}`}>
      {variant === "labeled" && active ? (
        <div
          className="pointer-events-none absolute bottom-full left-0 z-50 mb-2 max-w-xs rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-neutral-600 dark:bg-ink-900"
          role="tooltip"
        >
          <p className="font-bengali font-medium text-zinc-900 dark:text-zinc-50">{active.labelBn}</p>
          <p className="text-zinc-600 dark:text-zinc-400">{active.labelEn}</p>
          <p className="mt-1 font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
            {formatCoveragePercent(active.count, total)} · {active.count}{" "}
            {active.count === 1 ? "source" : "sources"}
          </p>
        </div>
      ) : null}

      <div
        className={`spectrum-bar spectrum-bar--${variant}`}
        role="img"
        aria-label={barLabel || "Coverage spectrum"}
        onMouseLeave={() => setActiveId(null)}
      >
        {visible.map((segment) => {
          const label = variant === "labeled" ? labeledSegmentText(segment, total) : "";

          if (variant === "strip") {
            return (
              <span
                key={segment.id}
                className="spectrum-bar-segment"
                style={segmentStyle(segment)}
                title={segment.tooltip}
              />
            );
          }

          return (
            <button
              key={segment.id}
              type="button"
              className="spectrum-bar-segment spectrum-bar-segment--interactive"
              style={segmentStyle(segment)}
              title={segment.tooltip}
              aria-label={segmentAriaLabel(segment, total)}
              onMouseEnter={() => setActiveId(segment.id)}
              onFocus={() => setActiveId(segment.id)}
              onBlur={() => setActiveId(null)}
            >
              {label ? (
                <span
                  className={`spectrum-bar-label font-bengali tabular-nums${
                    segment.width < 14 ? " spectrum-bar-label--compact" : ""
                  }`}
                >
                  {label}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
