import "server-only";

import { REFERRAL_INVITE_PATH } from "@/lib/referrals/constants";

export function referralSiteOrigin(requestUrl: string): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  try {
    return new URL(requestUrl).origin;
  } catch {
    const vercel = process.env.VERCEL_URL?.trim();
    if (vercel) return `https://${vercel.replace(/\/$/, "")}`;
    return "http://localhost:3000";
  }
}

export function referralInviteUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, "")}${REFERRAL_INVITE_PATH}/${encodeURIComponent(token)}`;
}
