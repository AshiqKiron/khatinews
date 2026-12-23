import { FACTUAL_COVERAGE_COPY } from "@/lib/reporting-spectrum";

type Props = {
  compact?: boolean;
  className?: string;
};

/** Grey factual label — replaces spectrum bars on opinion-free reporting stories. */
export function FactualCoverageChip({ compact, className = "" }: Props) {
  return (
    <span
      className={`inline-flex w-full items-center justify-center rounded-md font-bengali font-medium leading-snug ${
        compact ? "min-h-8 px-3 text-[11px]" : "min-h-9 px-3 text-xs"
      } ${className}`}
      style={{
        backgroundColor: FACTUAL_COVERAGE_COPY.fill,
        color: FACTUAL_COVERAGE_COPY.textColor,
      }}
      title={`${FACTUAL_COVERAGE_COPY.labelEn} · ${FACTUAL_COVERAGE_COPY.labelBn}`}
    >
      <span className="tabular-nums">
        {FACTUAL_COVERAGE_COPY.labelEn}{" "}
        <span className="font-bengali">({FACTUAL_COVERAGE_COPY.labelBn})</span>
      </span>
    </span>
  );
}