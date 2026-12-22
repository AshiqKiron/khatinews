import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { REFERRAL_TOKEN_BYTES } from "@/lib/referrals/constants";

export function createReferralToken(): string {
  return randomBytes(REFERRAL_TOKEN_BYTES).toString("base64url");
}

export function hashReferralToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function isReferralTokenShape(token: string): boolean {
  return /^[A-Za-z0-9_-]{32,64}$/.test(token);
}
