import type { Metadata } from "next";
import Link from "next/link";

import { OutboundLink } from "@/components/OutboundLink";
import {
  ECHO_CHAMBER_BAND_LABEL_BN,
  ECHO_CHAMBER_BAND_LABEL_EN,
  buildEchoChamberShareUrl,
  echoChamberOwnerWhyBn,
  echoChamberOwnerWhyEn,
  echoChamberShareCardPath,
  echoChamberSkippedWhyBn,
  echoChamberSkippedWhyEn,
  parseEchoChamberShareSearchParams,
  type EchoChamberBand,
  type EchoChamberShareSnapshot,
} from "@/lib/echo-chamber";
import { lookupMediaGroupUrl } from "@/lib/source-media-ownership";
import { resolveMetadataBaseOrigin, toAbsoluteShareUrl } from "@/lib/story-share";

export const runtime = "nodejs";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const BAND_CLASS: Record<EchoChamberBand, string> = {
  narrow:
    "border-rose-300/80 bg-rose-50 text-rose-950 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-50",
  mixed:
    "border-amber-300/80 bg-amber-50 text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-50",
  wide:
    "border-emerald-300/80 bg-emerald-50 text-emerald-950 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-50",
};

function snapshotDescription(snapshot: EchoChamberShareSnapshot): string {
  const parts = [
    `Echo chamber score ${snapshot.score} — ${ECHO_CHAMBER_BAND_LABEL_EN[snapshot.band].toLowerCase()}.`,
  ];
  if (snapshot.ownerLabel && snapshot.ownerPct !== undefined) {
    parts.push(
      echoChamberOwnerWhyEn({
        key: snapshot.ownerLabel,
        label: snapshot.ownerLabel,
        url: null,
        count: 0,
        pct: snapshot.ownerPct,
      }),
    );
  }
  const skipped = echoChamberSkippedWhyEn(snapshot.skipped);
  if (skipped) parts.push(skipped);
  return parts.join(" ");
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const snapshot = parseEchoChamberShareSearchParams(await searchParams);
  if (!snapshot) {
    return {
      title: "Echo chamber score · khatinews.com",
      description:
        "One number from unique outlets, unique owners, missing perspective buckets, and factuality mix.",
    };
  }

  const origin = resolveMetadataBaseOrigin();
  const pageUrl = buildEchoChamberShareUrl(snapshot, origin);
  const imageUrl = toAbsoluteShareUrl(echoChamberShareCardPath(snapshot), origin);
  const title = `Echo chamber ${snapshot.score} — ${ECHO_CHAMBER_BAND_LABEL_EN[snapshot.band]}`;
  const description = snapshotDescription(snapshot);

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      images: [{ url: imageUrl, width: 1080, height: 1080, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function EchoChamberSharePage({ searchParams }: PageProps) {
  const snapshot = parseEchoChamberShareSearchParams(await searchParams);

  if (!snapshot) {
    return (
      <div className="dashboard-measure space-y-4 pb-4">
        <h1 className="page-title">Echo chamber score</h1>
        <p className="font-bengali text-lg text-zinc-600 dark:text-zinc-300">ইকো চেম্বার স্কোর</p>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Open stories on khatinews.com, then share your 0–100 score from Profile. Free readers see
          narrow / mixed / wide. Pro sees which owner and which side they skipped.
        </p>
        <p>
          <Link href="/profile" className="text-accent hover:underline">
            Go to Profile
          </Link>
        </p>
      </div>
    );
  }

  const ownerUrl = snapshot.ownerLabel ? lookupMediaGroupUrl(snapshot.ownerLabel) : null;
  const skippedEn = echoChamberSkippedWhyEn(snapshot.skipped);
  const skippedBn = echoChamberSkippedWhyBn(snapshot.skipped);

  return (
    <div className="dashboard-measure space-y-6 pb-4">
      <p className="text-sm text-zinc-500">
        <Link href="/" className="text-accent hover:underline">
          Home
        </Link>
        <span aria-hidden> · </span>
        <Link href="/profile" className="text-accent hover:underline">
          Profile
        </Link>
      </p>

      <section className={`rounded-xl border px-4 py-6 ${BAND_CLASS[snapshot.band]}`}>
        <p className="text-[11px] font-semibold tracking-wide opacity-80">
          <span className="font-bengali text-sm font-semibold">ইকো চেম্বার</span>
          <span> · Echo chamber</span>
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-display text-6xl font-semibold tabular-nums tracking-tight sm:text-7xl">
              {snapshot.score}
            </p>
            <p className="mt-1 text-sm opacity-70">out of 100</p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-semibold uppercase tracking-wide whitespace-nowrap">
              {ECHO_CHAMBER_BAND_LABEL_EN[snapshot.band]}
            </p>
            <p className="font-bengali text-base">{ECHO_CHAMBER_BAND_LABEL_BN[snapshot.band]}</p>
          </div>
        </div>

        {snapshot.ownerLabel && snapshot.ownerPct !== undefined ? (
          <p className="mt-5 text-sm leading-relaxed">
            {snapshot.ownerPct}% of the papers this reader opened are owned by{" "}
            {ownerUrl ? (
              <OutboundLink
                href={ownerUrl}
                className="font-medium underline underline-offset-2 hover:text-accent"
              >
                {snapshot.ownerLabel}
              </OutboundLink>
            ) : (
              <span className="font-medium">{snapshot.ownerLabel}</span>
            )}
            .
            <span className="mt-0.5 block font-bengali text-sm opacity-80">
              {echoChamberOwnerWhyBn({
                key: snapshot.ownerLabel,
                label: snapshot.ownerLabel,
                url: null,
                count: 0,
                pct: snapshot.ownerPct,
              })}
            </span>
          </p>
        ) : null}

        {skippedEn && skippedBn ? (
          <p className="mt-3 text-sm leading-relaxed">
            {skippedEn}
            <span className="mt-0.5 block font-bengali text-sm opacity-80">{skippedBn}</span>
          </p>
        ) : null}
      </section>

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        One number from unique outlets, unique owners, missing perspective buckets, and factuality
        mix.{" "}
        <Link href="/profile" className="text-accent hover:underline">
          Check yours on Profile
        </Link>
        .
      </p>
    </div>
  );
}
