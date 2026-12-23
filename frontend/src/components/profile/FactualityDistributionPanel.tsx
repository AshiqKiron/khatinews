import Link from "next/link";

import {
  FACTUALITY_TIER_BAR_CLASS,
  FACTUALITY_TIER_ORDER,
  FACTUALITY_TIER_LABEL_BN,
} from "@/lib/source-factuality";
import { formatIntegerBn } from "@/lib/bn-numerals";
import type { FactualityDistribution } from "@/lib/reading-history";

type Props = {
  distribution: FactualityDistribution;
  articleClicksEnabled: boolean;
  variant?: "panel" | "inline";
};

function FactualityIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043 3.745 3.745 0 0 1-2.652 1.095 3.745 3.745 0 0 1-2.652-1.095 3.745 3.745 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.745 3.745 0 0 1 3.296-1.043 3.745 3.745 0 0 1 2.652-1.095 3.745 3.745 0 0 1 2.652 1.095 3.745 3.745 0 0 1 3.296 1.043 3.745 3.745 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z"
      />
    </svg>
  );
}

function FactualitySpectrumBar({ distribution }: { distribution: FactualityDistribution }) {
  const segments = distribution.rows.filter((row) => row.count > 0);
  if (segments.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div
        className="flex h-9 w-full overflow-hidden rounded-lg text-[10px] font-semibold text-white sm:h-10 sm:text-xs"
        role="img"
        aria-label="আপনার পড়া আউটলেটের ফ্যাকচুয়ালিটি বণ্টন"
      >
        {segments.map((row) => (
          <div
            key={row.tier}
            className={`flex min-w-0 items-center justify-center px-0.5 text-center tabular-nums ${FACTUALITY_TIER_BAR_CLASS[row.tier]}`}
            style={{ flex: `${Math.max(row.pct, 6)} 1 0%` }}
            title={`${FACTUALITY_TIER_LABEL_BN[row.tier]} ${formatIntegerBn(row.pct)}%`}
          >
            {row.pct >= 12 ? `${formatIntegerBn(row.pct)}%` : null}
          </div>
        ))}
      </div>
      <div className="font-bengali grid grid-cols-5 gap-1 text-center text-[10px] leading-tight text-zinc-600 sm:text-xs dark:text-zinc-400">
        {FACTUALITY_TIER_ORDER.map((tier) => (
          <span key={tier}>{FACTUALITY_TIER_LABEL_BN[tier]}</span>
        ))}
      </div>
    </div>
  );
}

export function FactualityDistributionPanel({
  distribution,
  articleClicksEnabled,
  variant = "panel",
}: Props) {
  const emptyMessageBn = articleClicksEnabled
    ? "কয়েকটি স্টোরি খুললে আপনার পড়ায় কোন আউটলেটের ফ্যাকচুয়ালিটি গ্রেড আসে তা দেখা যাবে।"
    : "স্টোরি খুললে আউটলেটের ফ্যাকচুয়ালিটি দেখা যাবে।";

  const body =
    distribution.totalTracked > 0 ? (
      <>
        <p className="mb-5 font-bengali text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <span className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
            {formatIntegerBn(distribution.highFactualityPct)}%
          </span>
          <br />
          <span className="font-medium text-zinc-900 dark:text-zinc-100">উচ্চ ফ্যাকচুয়ালিটি</span>
        </p>
        <FactualitySpectrumBar distribution={distribution} />
        <p className="mt-4 font-bengali text-xs text-zinc-500 dark:text-zinc-400">
          এই ডিভাইসে ট্র্যাক করা {formatIntegerBn(distribution.totalTracked)}টি আলাদা আউটলেটের ভিত্তিতে;
          প্রতিটি আউটলেট একবার গণনা হয়।
        </p>
      </>
    ) : (
      <p className="font-bengali rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        {emptyMessageBn}
      </p>
    );

  const intro = (
    <p className="font-bengali text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
      ফ্যাকচুয়ালিটি আউটলেট-ভিত্তিক — এই চার্ট দেখায় আপনার পড়া খবর কতটা শক্ত রিপোর্টিংয়ের উৎস থেকে
      আসে।{" "}
      <Link href="/how-it-works#factuality" className="text-accent hover:underline">
        আরও জানুন।
      </Link>
    </p>
  );

  if (variant === "inline") {
    return (
      <section className="space-y-3" aria-label="ফ্যাকচুয়ালিটি বণ্টন">
        <div className="flex items-center gap-2">
          <FactualityIcon className="h-4 w-4 text-zinc-700 dark:text-zinc-200" />
          <h3 className="font-bengali text-sm font-semibold text-zinc-500">ফ্যাকচুয়ালিটি বণ্টন</h3>
        </div>
        {intro}
        <div>{body}</div>
      </section>
    );
  }

  return (
    <section className="profile-panel" aria-label="ফ্যাকচুয়ালিটি বণ্টন">
      <div className="profile-panel__header flex items-center gap-2.5 px-4 py-3">
        <FactualityIcon className="h-5 w-5 text-zinc-800 dark:text-zinc-100" />
        <div>
          <h2 className="font-bengali text-base font-semibold text-zinc-900 dark:text-zinc-50">
            ফ্যাকচুয়ালিটি বণ্টন
          </h2>
          <p className="font-bengali text-xs text-zinc-500 dark:text-zinc-400">
            আপনি যে আউটলেট পড়েন তার ফ্যাকচুয়ালিটি মিশ্রণ
          </p>
        </div>
      </div>
      <div className="space-y-4 px-4 py-5">
        {intro}
        {body}
      </div>
    </section>
  );
}