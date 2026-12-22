import "server-only";

import { sanitizeDisplayName } from "@/lib/auth-input";
import type { Database } from "@/lib/database.types";
import { REFERRAL_MAX_FREE_MONTHS } from "@/lib/referrals/constants";
import { isReferralEmailConfigured } from "@/lib/referrals/email";
import type { ReferralHistoryItem, ReferralShareState } from "@/lib/referrals/types";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/service";

type ReferralRow = Database["public"]["Tables"]["referrals"]["Row"];

function effectiveStatus(row: ReferralRow): ReferralHistoryItem["status"] {
  if (row.status === "pending" && new Date(row.expires_at).getTime() <= Date.now()) {
    return "expired";
  }
  return row.status;
}

function mapHistoryItem(row: ReferralRow): ReferralHistoryItem {
  return {
    id: row.id,
    recipientEmail: row.recipient_email,
    status: effectiveStatus(row),
    createdAt: row.created_at,
    acceptedAt: row.accepted_at,
  };
}

export async function listReferralsForUser(input: {
  userId: string;
  displayName: string | null;
}): Promise<ReferralShareState | null> {
  const service = createServiceRoleSupabaseClient();
  if (!service) return null;

  const [{ data: rows, error }, { count: grantCount }] = await Promise.all([
    service
      .from("referrals")
      .select("*")
      .eq("referrer_id", input.userId)
      .order("created_at", { ascending: false }),
    service
      .from("referral_grants")
      .select("id", { count: "exact", head: true })
      .eq("user_id", input.userId),
  ]);

  if (error) {
    throw new Error(error.message);
  }

  const monthsEarned = grantCount ?? 0;
  const referrals = (rows ?? []).map((row) => mapHistoryItem(row as ReferralRow));
  const pendingCount = referrals.filter((item) => item.status === "pending").length;

  return {
    senderName: input.displayName ? sanitizeDisplayName(input.displayName) : "",
    monthsEarned,
    monthsRemaining: Math.max(0, REFERRAL_MAX_FREE_MONTHS - monthsEarned),
    pendingCount,
    referrals,
    emailDeliveryConfigured: isReferralEmailConfigured(),
  };
}
