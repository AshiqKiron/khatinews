"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { authInputClassName, authSubmitClassName } from "@/components/auth/auth-form-styles";
import {
  fetchReferralShareState,
  sendReferralInviteRequest,
} from "@/lib/referrals/client";
import { REFERRAL_MAX_FREE_MONTHS } from "@/lib/referrals/constants";
import type { ReferralHistoryItem, ReferralShareState } from "@/lib/referrals/types";
import { useProAccess } from "@/lib/use-pro-access";

function statusLabel(status: ReferralHistoryItem["status"]): string {
  switch (status) {
    case "accepted":
      return "Claimed";
    case "expired":
      return "Expired";
    default:
      return "Pending";
  }
}

function statusClass(status: ReferralHistoryItem["status"]): string {
  switch (status) {
    case "accepted":
      return "text-emerald-400";
    case "expired":
      return "text-zinc-500";
    default:
      return "text-amber-400";
  }
}

export function ReferralSharePanel() {
  const { registered, proKnown } = useProAccess();
  const [state, setState] = useState<ReferralShareState | null>(null);
  const [senderName, setSenderName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!proKnown || !registered) return;
    let cancelled = false;
    void (async () => {
      try {
        const next = await fetchReferralShareState();
        if (cancelled) return;
        setState(next);
        setSenderName((current) => current || next.senderName);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load referrals.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [proKnown, registered]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setCopied(false);
    setLastInviteUrl(null);
    try {
      const result = await sendReferralInviteRequest({ senderName, recipientEmail });
      setRecipientEmail("");
      setLastInviteUrl(result.inviteUrl);
      setNotice(
        result.emailSent
          ? `Invite sent to ${result.referral.recipientEmail}.`
          : `Invite created for ${result.referral.recipientEmail}. Copy the link and send it to your friend.`,
      );
      const next = await fetchReferralShareState();
      setState(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send invite.");
    } finally {
      setLoading(false);
    }
  }

  async function copyInvite() {
    if (!lastInviteUrl) return;
    try {
      await navigator.clipboard.writeText(lastInviteUrl);
      setCopied(true);
    } catch {
      setCopied(false);
      setError("Could not copy the invite link.");
    }
  }

  const referrals = state?.referrals ?? [];
  const monthsRemaining = state?.monthsRemaining ?? REFERRAL_MAX_FREE_MONTHS;

  return (
    <section id="refer" className="plans-frame scroll-mt-24 space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-ink-900/50 p-5 sm:p-8">
        <h2 className="font-display text-2xl text-zinc-50 sm:text-3xl">Share 1 month of free Pro</h2>
        <p className="mt-2 font-bengali text-zinc-400">১ মাসের ফ্রি Pro শেয়ার করুন</p>
        <p className="mt-3 max-w-2xl text-sm text-zinc-400">
          Share 1 free month of khatinews Pro with friends and add 1 month of Pro to your account
          for every referral*
        </p>
        <p className="mt-1 font-bengali text-sm text-zinc-500">
          বন্ধুদের ১ মাসের khatinews Pro উপহার দিন — প্রতিটি সফল রেফারেলে আপনার অ্যাকাউন্টেও ১ মাস যোগ হবে*
        </p>

        {!registered ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/sign-up?next=/pro%23refer"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-ink-950"
            >
              Create an account to share
            </Link>
            <Link href="/sign-in?next=/pro%23refer" className="text-sm text-accent hover:underline">
              Sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 max-w-md space-y-4">
            <label className="block text-sm text-zinc-300">
              Enter your name (so your recipient knows who it&apos;s from)
              <input
                type="text"
                autoComplete="name"
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
                className={authInputClassName}
                required
                maxLength={80}
              />
            </label>
            <label className="block text-sm text-zinc-300">
              Enter your friend&apos;s email
              <input
                type="email"
                autoComplete="off"
                value={recipientEmail}
                onChange={(event) => setRecipientEmail(event.target.value)}
                className={authInputClassName}
                required
              />
            </label>
            {error ? <p className="text-sm text-red-400">{error}</p> : null}
            {notice ? <p className="text-sm text-emerald-400">{notice}</p> : null}
            {lastInviteUrl ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyInvite()}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  {copied ? "Copied" : "Copy invite link"}
                </button>
                {!state?.emailDeliveryConfigured ? (
                  <p className="text-xs text-zinc-500">
                    Email delivery is not configured on this server, so share the link directly.
                  </p>
                ) : null}
              </div>
            ) : null}
            <button type="submit" className={authSubmitClassName} disabled={loading}>
              {loading ? "Sending…" : "Send"}
            </button>
          </form>
        )}

        <p className="mt-4 text-xs text-zinc-500">
          *Limited to {REFERRAL_MAX_FREE_MONTHS} months of free Pro per person.
          {registered && state ? ` You have ${monthsRemaining} month${monthsRemaining === 1 ? "" : "s"} remaining.` : ""}
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-ink-900/40 p-5 sm:p-8">
        <h3 className="text-lg font-medium text-zinc-100">Referral History</h3>
        <p className="mt-1 font-bengali text-sm text-zinc-500">রেফারেল ইতিহাস</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[20rem] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="py-2 pr-4 font-medium">Previous Referral</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {referrals.length === 0 ? (
                <tr>
                  <td className="py-6 text-zinc-500" colSpan={2}>
                    No referrals
                  </td>
                </tr>
              ) : (
                referrals.map((item) => (
                  <tr key={item.id} className="border-b border-zinc-800/80">
                    <td className="py-3 pr-4 text-zinc-200">{item.recipientEmail}</td>
                    <td className={`py-3 ${statusClass(item.status)}`}>{statusLabel(item.status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {referrals.length === 0 ? (
          <p className="mt-2 text-center text-sm font-medium text-zinc-400">No Referrals Yet!</p>
        ) : null}
      </div>
    </section>
  );
}
