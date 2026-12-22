"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  claimReferralInviteRequest,
  fetchReferralInvitePreview,
} from "@/lib/referrals/client";
import { setSessionProAccess } from "@/lib/pro-session";
import type { ReferralInvitePreview } from "@/lib/referrals/types";
import { useProAccess } from "@/lib/use-pro-access";

type Props = {
  token: string;
};

export function ReferralInvitePanel({ token }: Props) {
  const { registered, proKnown } = useProAccess();
  const [invite, setInvite] = useState<ReferralInvitePreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const inFlight = useRef(false);

  const nextPath = `/pro/invite/${encodeURIComponent(token)}`;

  const claim = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setClaiming(true);
    setClaimError(null);
    try {
      await claimReferralInviteRequest(token);
      setClaimed(true);
      try {
        const response = await fetch("/api/me/pro");
        if (response.ok) {
          const payload = (await response.json()) as { isPro?: boolean };
          setSessionProAccess(Boolean(payload.isPro));
        }
      } catch {
        /* keep previous Pro flag */
      }
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : "Could not claim this invite.");
    } finally {
      inFlight.current = false;
      setClaiming(false);
    }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const preview = await fetchReferralInvitePreview(token);
        if (cancelled) return;
        if (!preview) {
          setLoadError("This invite link is not valid.");
          return;
        }
        setInvite(preview);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Could not load this invite.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!invite || invite.status !== "pending" || !proKnown || !registered) return;
    void claim();
  }, [invite, proKnown, registered, claim]);

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <h1 className="page-title">Invite unavailable</h1>
        <p className="text-sm text-zinc-400">{loadError}</p>
        <Link href="/pro" className="text-sm text-accent hover:underline">
          See khatinews Pro
        </Link>
      </div>
    );
  }

  if (!invite) {
    return <p className="text-center text-sm text-zinc-500">Loading invite…</p>;
  }

  if (invite.status === "expired") {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <h1 className="page-title">This invite expired</h1>
        <p className="text-sm text-zinc-400">Ask your friend to send a new khatinews Pro invite.</p>
        <Link href="/pro" className="text-sm text-accent hover:underline">
          See plans
        </Link>
      </div>
    );
  }

  if (claimed) {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <h1 className="page-title">You have 1 month of Pro</h1>
        <p className="font-bengali text-zinc-400">আপনি ১ মাসের Pro পেয়েছেন</p>
        <p className="text-sm text-zinc-400">
          {invite.senderName} shared a free month of khatinews Pro with you. Follow stories and
          catch when coverage shifts.
        </p>
        <Link href="/" className="pro-cta inline-flex rounded-lg px-4 py-2 text-sm font-medium">
          Start reading
        </Link>
      </div>
    );
  }

  if (invite.status === "accepted") {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <h1 className="page-title">This invite was already claimed</h1>
        <p className="text-sm text-zinc-400">Each khatinews Pro gift can only be used once.</p>
        <Link href="/pro" className="text-sm text-accent hover:underline">
          See plans
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 text-center">
      <h1 className="page-title">1 month of free Pro</h1>
      <p className="text-lg text-zinc-200">{invite.senderName} sent you 1 month of khatinews Pro</p>
      <p className="font-bengali text-sm text-zinc-400">
        {invite.senderName} আপনাকে ১ মাসের khatinews Pro উপহার দিয়েছেন
      </p>
      {claimError ? <p className="text-sm text-red-400">{claimError}</p> : null}
      {!proKnown || claiming ? (
        <p className="text-sm text-zinc-500">{claiming ? "Claiming your month…" : "Loading…"}</p>
      ) : !registered ? (
        <div className="flex flex-col items-center gap-3">
          <Link
            href={`/sign-up?next=${encodeURIComponent(nextPath)}`}
            className="pro-cta inline-flex rounded-lg px-4 py-2 text-sm font-medium"
          >
            Create an account to claim
          </Link>
          <Link href={`/sign-in?next=${encodeURIComponent(nextPath)}`} className="text-sm text-accent hover:underline">
            Sign in
          </Link>
          <p className="text-xs text-zinc-500">Use the email this invite was sent to.</p>
        </div>
      ) : (
        <button type="button" className="pro-cta inline-flex rounded-lg px-4 py-2 text-sm font-medium" onClick={() => void claim()}>
          Claim 1 month of Pro
        </button>
      )}
    </div>
  );
}
