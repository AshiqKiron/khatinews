import "server-only";

import { normalizeEmail } from "@/lib/auth-input";
import type { Database } from "@/lib/database.types";
import { grantReferralProMonth } from "@/lib/referrals/grant-pro-month";
import { hashReferralToken, isReferralTokenShape } from "@/lib/referrals/token";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/service";

type ReferralRow = Database["public"]["Tables"]["referrals"]["Row"];

export type ClaimReferralResult =
  | { ok: true; referrerGranted: boolean; recipientGranted: boolean }
  | { ok: false; status: number; error: string };

export async function claimReferralInvite(input: {
  token: string;
  userId: string;
  userEmail: string | null;
}): Promise<ClaimReferralResult> {
  if (!isReferralTokenShape(input.token)) {
    return { ok: false, status: 400, error: "This invite link is not valid." };
  }
  const email = input.userEmail ? normalizeEmail(input.userEmail) : "";
  if (!email) {
    return { ok: false, status: 400, error: "Your account needs an email address to claim this invite." };
  }

  const service = createServiceRoleSupabaseClient();
  if (!service) {
    return { ok: false, status: 503, error: "Referrals are not configured." };
  }

  const tokenHash = hashReferralToken(input.token);
  const { data: row, error: lookupError } = await service
    .from("referrals")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (lookupError) {
    return { ok: false, status: 500, error: "Could not claim this invite." };
  }
  if (!row) {
    return { ok: false, status: 404, error: "This invite link is not valid." };
  }

  const referral = row as ReferralRow;
  if (referral.status === "accepted") {
    if (referral.accepted_by_user_id === input.userId) {
      return { ok: true, referrerGranted: false, recipientGranted: false };
    }
    return { ok: false, status: 400, error: "This invite was already claimed." };
  }

  const expiresAt = new Date(referral.expires_at);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
    if (referral.status === "pending") {
      await service.from("referrals").update({ status: "expired" }).eq("id", referral.id).eq("status", "pending");
    }
    return { ok: false, status: 400, error: "This invite has expired." };
  }

  if (referral.referrer_id === input.userId) {
    return { ok: false, status: 400, error: "You cannot claim your own invite." };
  }

  if (email !== referral.recipient_email) {
    return {
      ok: false,
      status: 403,
      error: "Sign in with the email this invite was sent to.",
    };
  }

  const { data: alreadyAccepted } = await service
    .from("referrals")
    .select("id")
    .eq("accepted_by_user_id", input.userId)
    .maybeSingle();
  if (alreadyAccepted) {
    return { ok: false, status: 400, error: "Your account already claimed a referral." };
  }

  const acceptedAt = new Date().toISOString();
  const { data: accepted, error: acceptError } = await service
    .from("referrals")
    .update({
      status: "accepted",
      accepted_by_user_id: input.userId,
      accepted_at: acceptedAt,
    })
    .eq("id", referral.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (acceptError) {
    if (acceptError.code === "23505") {
      return { ok: false, status: 400, error: "This invite was already claimed." };
    }
    return { ok: false, status: 500, error: "Could not claim this invite." };
  }
  if (!accepted) {
    return { ok: false, status: 400, error: "This invite was already claimed." };
  }

  const recipientGrant = await grantReferralProMonth(service, input.userId, referral.id);
  const referrerGrant = await grantReferralProMonth(service, referral.referrer_id, referral.id);

  return {
    ok: true,
    referrerGranted: referrerGrant.granted,
    recipientGranted: recipientGrant.granted,
  };
}
