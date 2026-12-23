"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { OutboundLink } from "@/components/OutboundLink";
import {
  ECHO_CHAMBER_BAND_LABEL_BN,
  buildEchoChamberShareUrl,
  computeEchoChamberScore,
  echoChamberShareSnapshot,
  echoChamberSkippedWhyBn,
  echoChamberWideWhyBn,
  type EchoChamberBand,
  type EchoChamberScore,
} from "@/lib/echo-chamber";
import { sendEchoChamberShare } from "@/lib/echo-chamber-share";
import { formatIntegerBn } from "@/lib/bn-numerals";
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
  const skippedBn = echoChamberSkippedWhyBn(result.skippedPerspectives);
  const hasOwner = Boolean(owner);
  const hasSkipped = Boolean(skippedBn);
  const showWide = !hasOwner && !hasSkipped;

  return (
    <div className="space-y-2 border-t border-current/15 pt-4">
      {owner ? (
        <p className="font-bengali text-sm leading-relaxed">
          আপনার পড়া কাগজের {formatIntegerBn(owner.pct)}%{" "}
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
          -এর মালিকানায়।
        </p>
      ) : null}
      {skippedBn ? <p className="font-bengali text-sm leading-relaxed">{skippedBn}</p> : null}
      {showWide ? (
        <p className="font-bengali text-sm leading-relaxed">{echoChamberWideWhyBn()}</p>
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
        aria-label="ইকো চেম্বার স্কোর"
        aria-busy
      >
        <p className="font-bengali text-sm font-semibold text-zinc-700 dark:text-zinc-200">ইকো চেম্বার</p>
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
        <h2
          id="echo-chamber-heading"
          className="font-bengali text-lg font-semibold text-zinc-900 dark:text-zinc-50"
        >
          ইকো চেম্বার স্কোর
        </h2>
        <p className="mt-3 font-bengali text-sm text-zinc-600 dark:text-zinc-400">
          কয়েকটি স্টোরি খুললে ০–১০০ স্কোর দেখা যাবে।
        </p>
      </section>
    );
  }

  const band = result.band;

  return (
    <section
      className={`rounded-xl border px-4 py-5 ${BAND_CLASS[band]}`}
      aria-labelledby="echo-chamber-heading"
    >
      <h2 id="echo-chamber-heading" className="sr-only">
        ইকো চেম্বার স্কোর {formatIntegerBn(result.score)} — {ECHO_CHAMBER_BAND_LABEL_BN[band]}
      </h2>
      <p className={`font-bengali text-sm font-semibold ${BAND_ACCENT[band]}`}>ইকো চেম্বার</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-6xl font-semibold tabular-nums tracking-tight sm:text-7xl">
            {result.score}
          </p>
          <p className="mt-1 font-bengali text-sm text-current/70">১০০-এর মধ্যে</p>
        </div>
        <p className="font-bengali text-2xl font-semibold">{ECHO_CHAMBER_BAND_LABEL_BN[band]}</p>
      </div>
      <p className="mt-3 font-bengali text-sm tabular-nums opacity-80">
        {formatIntegerBn(result.uniqueOutlets)}টি আলাদা আউটলেট
        <span aria-hidden> · </span>
        {formatIntegerBn(result.uniqueOwners)}টি মালিক
      </p>

      {showWhy ? <ProWhy result={result} /> : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void onShare()}
          disabled={sharing}
          className="font-bengali inline-flex h-9 items-center gap-1.5 rounded-full bg-current/10 px-3 text-xs font-semibold transition hover:bg-current/15 disabled:cursor-wait disabled:opacity-70"
        >
          <ShareIcon className="h-3.5 w-3.5" />
          শেয়ার
        </button>
        <button
          type="button"
          onClick={() => void onCopy()}
          className="font-bengali inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold opacity-80 transition hover:bg-current/10 hover:opacity-100"
        >
          {copied ? "লিংক কপি হয়েছে" : "লিংক কপি"}
        </button>
        <span className="sr-only" aria-live="polite">
          {copied ? "শেয়ার লিংক কপি হয়েছে" : sharing ? "শেয়ার হচ্ছে" : ""}
        </span>
      </div>
    </section>
  );
}
