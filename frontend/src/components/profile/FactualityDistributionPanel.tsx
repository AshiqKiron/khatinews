import Link from "next/link";

import {
  FACTUALITY_TIER_BAR_CLASS,
  FACTUALITY_TIER_ORDER,
  FACTUALITY_TIER_LABEL,
} from "@/lib/source-factuality";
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
        aria-label="Factuality distribution across outlets you read"
      >
        {segments.map((row) => (
          <div
            key={row.tier}
            className={`flex min-w-0 items-center justify-center px-0.5 text-center tabular-nums ${FACTUALITY_TIER_BAR_CLASS[row.tier]}`}
            style={{ flex: `${Math.max(row.pct, 6)} 1 0%` }}
            title={`${row.label} ${row.pct}%`}
          >
            {row.pct >= 12 ? `${row.pct}%` : null}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-5 gap-1 text-center text-[10px] leading-tight text-zinc-600 sm:text-xs dark:text-zinc-400">
        {FACTUALITY_TIER_ORDER.map((tier) => (
          <span key={tier}>{FACTUALITY_TIER_LABEL[tier]}</span>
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
  const emptyMessage = articleClicksEnabled
    ? "Open a few stories on khatinews.com to see which factuality grades appear in your reading."
    : "Open stories on khatinews.com to map outlets to factuality grades. Pro readers can also count outbound outlet clicks under My preferences.";
  const emptyMessageBn = articleClicksEnabled
    ? "কয়েকটি স্টোরি খুললে আপনার পড়ায় কোন আউটলেটের ফ্যাকচুয়ালিটি গ্রেড আসে তা দেখা যাবে।"
    : "স্টোরি খুললে আউটলেটের ফ্যাকচুয়ালিটি দেখা যাবে। প্রো ব্যবহারকারীরা My preferences-এ ক্লিক ট্র্যাকিং চালু করলে বাইরের লিংকও যোগ হয়।";

  const body =
    distribution.totalTracked > 0 ? (
      <>
        <p className="mb-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <span className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
            {distribution.highFactualityPct}%
          </span>
          <br />
          <span className="font-medium text-zinc-900 dark:text-zinc-100">High Factuality</span>
        </p>
        <FactualitySpectrumBar distribution={distribution} />
        <p className="mt-4 font-bengali text-xs text-zinc-500 dark:text-zinc-400">
          এই ডিভাইসে ট্র্যাক করা {distribution.totalTracked}টি আলাদা আউটলেটের ভিত্তিতে; প্রতিটি আউটলেট
          একবার গণনা হয়।
        </p>
      </>
    ) : (
      <p className="font-bengali rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-500">
        {emptyMessageBn ?? emptyMessage}
      </p>
    );

  const intro = (
    <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
      Factuality ratings are done at the outlet level, so this chart tells you how much of the news you
      read comes from sources with strong reporting practices.{" "}
      <Link href="/how-it-works#factuality" className="text-accent hover:underline">
        Learn more here
      </Link>
      .
    </p>
  );

  if (variant === "inline") {
    return (
      <section className="space-y-3" aria-label="Factuality distribution">
        <div className="flex items-center gap-2">
          <FactualityIcon className="h-4 w-4 text-zinc-700 dark:text-zinc-200" />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Factuality distribution
          </h3>
        </div>
        {intro}
        <div>{body}</div>
      </section>
    );
  }

  return (
    <section className="profile-panel" aria-label="Factuality distribution">
      <div className="profile-panel__header flex items-center gap-2.5 px-4 py-3">
        <FactualityIcon className="h-5 w-5 text-zinc-800 dark:text-zinc-100" />
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Factuality distribution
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