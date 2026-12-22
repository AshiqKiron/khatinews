import type { ReferralInvitePreview, ReferralShareState, SendReferralResult } from "@/lib/referrals/types";

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) return body.error;
  } catch {
    /* ignore */
  }
  return "Something went wrong.";
}

export async function fetchReferralShareState(): Promise<ReferralShareState> {
  const response = await fetch("/api/referrals", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  return (await response.json()) as ReferralShareState;
}

export async function sendReferralInviteRequest(input: {
  senderName: string;
  recipientEmail: string;
}): Promise<SendReferralResult> {
  const response = await fetch("/api/referrals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  return (await response.json()) as SendReferralResult;
}

export async function fetchReferralInvitePreview(token: string): Promise<ReferralInvitePreview | null> {
  const response = await fetch(`/api/referrals/invite/${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  return (await response.json()) as ReferralInvitePreview;
}

export async function claimReferralInviteRequest(token: string): Promise<void> {
  const response = await fetch("/api/referrals/claim", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!response.ok) {
    throw new Error(await readError(response));
  }
}
