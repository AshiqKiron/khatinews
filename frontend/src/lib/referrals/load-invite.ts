import "server-only";

import type { Database } from "@/lib/database.types";
import { hashReferralToken, isReferralTokenShape } from "@/lib/referrals/token";
import type { ReferralInvitePreview } from "@/lib/referrals/types";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/service";

type ReferralRow = Database["public"]["Tables"]["referrals"]["Row"];

export async function loadReferralInvite(token: string): Promise<ReferralInvitePreview | null> {
  if (!isReferralTokenShape(token)) return null;

  const service = createServiceRoleSupabaseClient();
  if (!service) return null;

  const { data, error } = await service
    .from("referrals")
    .select("sender_name, status, expires_at")
    .eq("token_hash", hashReferralToken(token))
    .maybeSingle();

  if (error || !data) return null;

  const row = data as Pick<ReferralRow, "sender_name" | "status" | "expires_at">;
  const expired =
    row.status === "pending" && new Date(row.expires_at).getTime() <= Date.now();

  return {
    senderName: row.sender_name,
    status: expired ? "expired" : row.status,
    expiresAt: row.expires_at,
  };
}
