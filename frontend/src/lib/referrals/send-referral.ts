import "server-only";

import type { Database } from "@/lib/database.types";
import {
  REFERRAL_INVITE_TTL_DAYS,
  REFERRAL_MAX_FREE_MONTHS,
  REFERRAL_MAX_PENDING,
} from "@/lib/referrals/constants";
import { isReferralEmailConfigured, sendReferralInviteEmail } from "@/lib/referrals/email";
import { consumeReferralSendAttempt } from "@/lib/referrals/rate-limit";
import { referralInviteUrl } from "@/lib/referrals/site-origin";
import { createReferralToken, hashReferralToken } from "@/lib/referrals/token";
import type { ReferralHistoryItem, SendReferralResult } from "@/lib/referrals/types";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/service";

type ReferralRow = Database["public"]["Tables"]["referrals"]["Row"];

function mapHistoryItem(row: ReferralRow): ReferralHistoryItem {
  return {
    id: row.id,
    recipientEmail: row.recipient_email,
    status: row.status,
    createdAt: row.created_at,
    acceptedAt: row.accepted_at,
  };
}

export type SendReferralInput = {
  referrerId: string;
  referrerEmail: string | null;
  senderName: string;
  recipientEmail: string;
  origin: string;
};

export type SendReferralFailure = { ok: false; status: number; error: string };
export type SendReferralOk = { ok: true } & SendReferralResult;

export async function sendReferralInvite(
  input: SendReferralInput,
): Promise<SendReferralOk | SendReferralFailure> {
  if (input.referrerEmail && input.referrerEmail === input.recipientEmail) {
    return { ok: false, status: 400, error: "You cannot refer your own email address." };
  }

  if (!consumeReferralSendAttempt(input.referrerId)) {
    return { ok: false, status: 429, error: "Too many invites. Try again in a few minutes." };
  }

  const service = createServiceRoleSupabaseClient();
  if (!service) {
    return { ok: false, status: 503, error: "Referrals are not configured." };
  }

  const { count: acceptedCount, error: acceptedError } = await service
    .from("referrals")
    .select("id", { count: "exact", head: true })
    .eq("referrer_id", input.referrerId)
    .eq("status", "accepted");
  if (acceptedError) {
    return { ok: false, status: 500, error: "Could not send invite." };
  }
  if ((acceptedCount ?? 0) >= REFERRAL_MAX_FREE_MONTHS) {
    return {
      ok: false,
      status: 400,
      error: "You've reached the 12-month limit of free Pro from referrals.",
    };
  }

  const { count: pendingCount, error: pendingError } = await service
    .from("referrals")
    .select("id", { count: "exact", head: true })
    .eq("referrer_id", input.referrerId)
    .eq("status", "pending");
  if (pendingError) {
    return { ok: false, status: 500, error: "Could not send invite." };
  }
  if ((pendingCount ?? 0) >= REFERRAL_MAX_PENDING) {
    return {
      ok: false,
      status: 400,
      error: "You already have 12 pending invites. Wait for friends to claim, or let unused invites expire.",
    };
  }

  const { data: claimedEmail } = await service
    .from("referrals")
    .select("id")
    .eq("recipient_email", input.recipientEmail)
    .eq("status", "accepted")
    .maybeSingle();
  if (claimedEmail) {
    return { ok: false, status: 400, error: "That email already claimed a khatinews Pro referral." };
  }

  const token = createReferralToken();
  const expires = new Date();
  expires.setDate(expires.getDate() + REFERRAL_INVITE_TTL_DAYS);

  const insertRow: Database["public"]["Tables"]["referrals"]["Insert"] = {
    referrer_id: input.referrerId,
    sender_name: input.senderName,
    recipient_email: input.recipientEmail,
    token_hash: hashReferralToken(token),
    status: "pending",
    expires_at: expires.toISOString(),
  };

  const { data: created, error: insertError } = await service
    .from("referrals")
    .insert(insertRow)
    .select("*")
    .single();

  if (insertError || !created) {
    if (insertError?.code === "23505") {
      return { ok: false, status: 400, error: "You already sent an invite to this email." };
    }
    return { ok: false, status: 500, error: "Could not send invite." };
  }

  const inviteUrl = referralInviteUrl(input.origin, token);
  let emailSent = false;
  if (isReferralEmailConfigured()) {
    const mailed = await sendReferralInviteEmail({
      recipientEmail: input.recipientEmail,
      senderName: input.senderName,
      inviteUrl,
    });
    emailSent = mailed.sent;
  }

  return {
    ok: true,
    referral: mapHistoryItem(created as ReferralRow),
    emailSent,
    inviteUrl,
  };
}
