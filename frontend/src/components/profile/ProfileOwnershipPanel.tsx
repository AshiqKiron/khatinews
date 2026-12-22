import { OutboundLink } from "@/components/OutboundLink";
import { ProfileHorizontalBars } from "@/components/profile/ProfileHorizontalBars";
import type { MediaOwnershipBreakdown } from "@/lib/reading-history";
import { topKnownMediaOwnerRow } from "@/lib/reading-history";

const OWNERSHIP_PANEL_TITLE_BN =
  "আপনি যে বাংলাদেশি পত্রিকা থেকে পড়েন তার মালিকানা";

type Props = {
  breakdown: MediaOwnershipBreakdown;
  /** When false, headline + bars still show from story opens; article-click hint omitted. */
  articleClicksEnabled: boolean;
  variant?: "panel" | "inline";
};

function BuildingIcon({ className }: { className?: string }) {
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
        d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"
      />
    </svg>
  );
}

export function ProfileOwnershipPanel({
  breakdown,
  articleClicksEnabled,
  variant = "panel",
}: Props) {
  const rows = breakdown.rows.map((row) => ({
    key: row.key,
    label: row.label,
    pct: row.pct,
    count: row.count,
    href: row.url ?? undefined,
  }));

  const topOwner = topKnownMediaOwnerRow(breakdown);
  const emptyMessage = articleClicksEnabled
    ? "Open a few stories on khatinews.com to see which Bangladeshi media groups appear in your reading."
    : "Open stories on khatinews.com to map outlets to local owners. Pro readers can also count outbound outlet clicks under My preferences.";
  const emptyMessageBn = articleClicksEnabled
    ? "কয়েকটি স্টোরি খুললে বাংলাদেশের কোন মালিকানার গ্রুপ আপনার পড়ায় আসে তা দেখা যাবে।"
    : "স্টোরি খুললে আউটলেটের স্থানীয় মালিকানা দেখা যাবে। প্রো ব্যবহারকারীরা My preferences-এ ক্লিক ট্র্যাকিং চালু করলে বাইরের লিংকও যোগ হয়।";

  const body = (
    <>
      {topOwner ? (
        <p className="mb-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <span className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
            {topOwner.pct}%
          </span>{" "}
          of the news organizations you read are owned by{" "}
          {topOwner.url ? (
            <OutboundLink
              href={topOwner.url}
              className="font-medium text-zinc-900 underline-offset-2 hover:text-accent hover:underline dark:text-zinc-100"
            >
              {topOwner.label}
            </OutboundLink>
          ) : (
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{topOwner.label}</span>
          )}
          .
        </p>
      ) : null}
      <ProfileHorizontalBars rows={rows} emptyMessage={emptyMessage} emptyMessageBn={emptyMessageBn} />
      {breakdown.totalTracked > 0 ? (
        <p className="mt-4 font-bengali text-xs text-zinc-500 dark:text-zinc-400">
          এই ডিভাইসে ট্র্যাক করা {breakdown.totalTracked}টি আলাদা আউটলেটের ভিত্তিতে। পরিচিত হলে প্যারেন্ট
          গ্রুপ দেখানো হয় (যেমন ট্রান্সকম, বসুন্ধরা)।
        </p>
      ) : null}
    </>
  );

  if (variant === "inline") {
    return (
      <section className="space-y-3" aria-label={OWNERSHIP_PANEL_TITLE_BN}>
        <div className="flex items-center gap-2">
          <BuildingIcon className="h-4 w-4 shrink-0 text-zinc-700 dark:text-zinc-200" />
          <h3 className="font-bengali text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-50">
            {OWNERSHIP_PANEL_TITLE_BN}
          </h3>
        </div>
        <div>{body}</div>
      </section>
    );
  }

  return (
    <section className="profile-panel" aria-label={OWNERSHIP_PANEL_TITLE_BN}>
      <div className="profile-panel__header flex items-center gap-2.5 px-4 py-3">
        <BuildingIcon className="h-5 w-5 shrink-0 text-zinc-800 dark:text-zinc-100" />
        <h2 className="font-bengali text-base font-semibold leading-snug text-zinc-900 dark:text-zinc-50">
          {OWNERSHIP_PANEL_TITLE_BN}
        </h2>
      </div>
      <div className="px-4 py-5">{body}</div>
    </section>
  );
}