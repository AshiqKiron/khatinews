"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { OutboundLink } from "@/components/OutboundLink";
import {
  ECHO_CHAMBER_BAND_LABEL_BN,
  ECHO_CHAMBER_BAND_LABEL_EN,
  buildEchoChamberShareUrl,
  computeEchoChamberScore,
  echoChamberOwnerWhyBn,
  echoChamberShareSnapshot,
  echoChamberSkippedWhyBn,
  echoChamberSkippedWhyEn,
  echoChamberWideWhyBn,
  echoChamberWideWhyEn,
  type EchoChamberBand,
  type EchoChamberScore,
} from "@/lib/echo-chamber";
import { sendEchoChamberShare } from "@/lib/echo-chamber-share";
import { readReadingHistory } from "@/lib/reading-history";

type Props = {
  isPro: boolean;
  proKnown: boolean;
  historyVersion?: number;
};

const BAND_CLASS: Record<EchoChamberBand, string> = {
  narrow:
    "border-rose-300/80 bg-rose-50 text-rose-950 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-50",
  mixed:
    "border-amber-300/80 bg-amber-50 text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-50",
  wide:
    "border-emerald-300/80 bg-emerald-50 text-emerald-950 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-50",
};

const BAND_ACCENT: Record<EchoChamberBand, string> = {
  narrow: "text-rose-800 dark:text-rose-200",
  mixed: "text-amber-800 dark:text-amber-200",
  wide: "text-emerald-800 dark:text-emerald-200",
};

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.59 13.51 6.83 3.98" />
      <path d="m15.41 6.51-6.82 3.98" />
    </svg>
  );
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    document.body.removeChild(input);
  }
}

function ProWhy({ result }: { result: EchoChamberScore }) {
  const owner = result.topOwner;
  const skippedEn = echoChamberSkippedWhyEn(result.skippedPerspectives);
  const skippedBn = echoChamberSkippedWhyBn(result.skippedPerspectives);
  const hasOwner = Boolean(owner);
  const hasSkipped = Boolean(skippedEn);
  const showWide = !hasOwner && !hasSkipped;

  return (
    <div className="space-y-2 border-t border-current/15 pt-4">
      {owner ? (
        <p className="text-sm leading-relaxed">
          <span className="font-semibold tabular-nums">{owner.pct}%</span> of the papers you read
          are owned by{" "}
          {owner.url ? (
            <OutboundLink
              href={owner.url}
              className="font-medium underline underline-offset-2 hover:text-accent"
            >
              {owner.label}
            </OutboundLink>
          ) : (
            <span className="font-medium">{owner.label}</span>
          )}
          .
          <span className="mt-0.5 block font-bengali text-sm opacity-80">
            {echoChamberOwnerWhyBn(owner)}
          </span>
        </p>
      ) : null}
      {skippedEn && skippedBn ? (
        <p className="text-sm leading-relaxed">
          {skippedEn}
          <span className="mt-0.5 block font-bengali text-sm opacity-80">{skippedBn}</span>
        </p>
      ) : null}
      {showWide ? (
        <p className="text-sm leading-relaxed">
          {echoChamberWideWhyEn()}
          <span className="mt-0.5 block font-bengali text-sm opacity-80">
            {echoChamberWideWhyBn()}
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function EchoChamberScoreCard({ isPro, proKnown, historyVersion = 0 }: Props) {
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const shareLock = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const result = useMemo(() => {
    void historyVersion;
    if (!mounted) return null;
    return computeEchoChamberScore(readReadingHistory(), { includeArticleClicks: isPro });
  }, [historyVersion, isPro, mounted]);

  const showWhy = proKnown && isPro;
  const snapshot = result ? echoChamberShareSnapshot(result, { includeWhy: showWhy }) : null;

  async function onShare() {
    if (!snapshot || shareLock.current) return;
    shareLock.current = true;
    setSharing(true);
    try {
      const outcome = await sendEchoChamberShare(snapshot);
      if (outcome === "failed") await onCopy();
    } finally {
      shareLock.current = false;
      setSharing(false);
    }
  }

  async function onCopy() {
    if (!snapshot) return;
    await copyText(buildEchoChamberShareUrl(snapshot));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  if (!mounted || result === null) {
    return (
      <section
        className="rounded-xl border border-zinc-200 px-4 py-5 dark:border-zinc-800"
        aria-label="Echo chamber score"
        aria-busy
      >
        <p className="text-[11px] font-semibold tracking-wide text-zinc-500">
          <span className="font-bengali text-sm font-semibold text-zinc-700 dark:text-zinc-200">
            ইকো চেম্বার
          </span>
          <span> · Echo chamber</span>
        </p>
        <div className="mt-3 h-24 rounded-lg bg-zinc-100 dark:bg-zinc-900" />
      </section>
    );
  }

  if (result.score === null || result.band === null) {
    return (
      <section
        className="rounded-xl border border-dashed border-zinc-300 px-4 py-5 dark:border-zinc-800"
        aria-labelledby="echo-chamber-heading"
      >
        <h2 id="echo-chamber-heading" className="font-display text-lg text-zinc-900 dark:text-zinc-50">
          Echo chamber score
        </h2>
        <p className="mt-1 font-bengali text-sm text-zinc-600 dark:text-zinc-400">ইকো চেম্বার স্কোর</p>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          Open a few stories on khatinews.com to get one number from unique outlets, owners, missing
          perspectives, and factuality mix.
        </p>
        <p className="mt-1 font-bengali text-sm text-zinc-500">
          কয়েকটি স্টোরি খুললে ০–১০০ স্কোর দেখা যাবে।
        </p>
      </section>
    );
  }

  const band = result.band;
  const outletLabel = result.uniqueOutlets === 1 ? "outlet" : "outlets";
  const ownerLabel = result.uniqueOwners === 1 ? "owner" : "owners";

  return (
    <section
      className={`rounded-xl border px-4 py-5 ${BAND_CLASS[band]}`}
      aria-labelledby="echo-chamber-heading"
    >
      <h2 id="echo-chamber-heading" className="sr-only">
        Echo chamber score {result.score} — {ECHO_CHAMBER_BAND_LABEL_EN[band]}
      </h2>
      <p className={`text-[11px] font-semibold tracking-wide ${BAND_ACCENT[band]}`}>
        <span className="font-bengali text-sm font-semibold">ইকো চেম্বার</span>
        <span className="opacity-75"> · Echo chamber</span>
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-6xl font-semibold tabular-nums tracking-tight sm:text-7xl">
            {result.score}
          </p>
          <p className="mt-1 text-sm text-current/70">out of 100</p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-semibold uppercase tracking-wide whitespace-nowrap">
            {ECHO_CHAMBER_BAND_LABEL_EN[band]}
          </p>
          <p className="font-bengali text-base">{ECHO_CHAMBER_BAND_LABEL_BN[band]}</p>
        </div>
      </div>
      <p className="mt-3 text-sm tabular-nums opacity-80">
        {result.uniqueOutlets} unique {outletLabel}
        <span aria-hidden> · </span>
        {result.uniqueOwners} {ownerLabel}
      </p>

      {showWhy ? <ProWhy result={result} /> : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void onShare()}
          disabled={sharing}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-current/10 px-3 text-xs font-semibold transition hover:bg-current/15 disabled:cursor-wait disabled:opacity-70"
        >
          <ShareIcon className="h-3.5 w-3.5" />
          Share
        </button>
        <button
          type="button"
          onClick={() => void onCopy()}
          className="inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold opacity-80 transition hover:bg-current/10 hover:opacity-100"
        >
          {copied ? "Link copied" : "Copy link"}
        </button>
        <span className="sr-only" aria-live="polite">
          {copied ? "Share link copied" : sharing ? "Sharing" : ""}
        </span>
      </div>
    </section>
  );
}
