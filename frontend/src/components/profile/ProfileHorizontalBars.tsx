import Link from "next/link";

import { OutboundLink } from "@/components/OutboundLink";
import { formatIntegerBn } from "@/lib/bn-numerals";

function isOutboundHref(href: string): boolean {
  return href.startsWith("http://") || href.startsWith("https://");
}

type Row = {
  key: string;
  label: string;
  labelBn?: string;
  pct: number;
  count: number;
  href?: string;
};

type Props = {
  rows: Row[];
  emptyMessage: string;
  emptyMessageBn?: string;
};

export function ProfileHorizontalBars({ rows, emptyMessage, emptyMessageBn }: Props) {
  if (rows.length === 0) {
    return (
      <p className="font-bengali rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        {emptyMessageBn ?? emptyMessage}
      </p>
    );
  }

  return (
    <ul className="space-y-4">
      {rows.map((row) => {
        const displayLabel = row.labelBn ?? row.label;
        const labelClass = row.labelBn
          ? "font-bengali font-medium text-zinc-900 dark:text-zinc-100"
          : "font-medium text-zinc-900 dark:text-zinc-100";
        const labelInner = <span className={labelClass}>{displayLabel}</span>;

        return (
          <li key={row.key}>
            <div className="flex items-end justify-between gap-3 text-sm">
              {row.href ? (
                isOutboundHref(row.href) ? (
                  <OutboundLink href={row.href} className="min-w-0 hover:text-accent">
                    {labelInner}
                  </OutboundLink>
                ) : (
                  <Link href={row.href} className="min-w-0 hover:text-accent">
                    {labelInner}
                  </Link>
                )
              ) : (
                <div className="min-w-0">{labelInner}</div>
              )}
              <span className="font-bengali shrink-0 tabular-nums text-zinc-600 dark:text-zinc-400">
                {formatIntegerBn(row.pct)}%
                <span className="ml-1.5 text-xs text-zinc-600">({formatIntegerBn(row.count)})</span>
              </span>
            </div>
            <div className="profile-meter-track">
              <div
                className="profile-meter-fill"
                style={{ width: `${Math.max(row.pct, row.count > 0 ? 3 : 0)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
