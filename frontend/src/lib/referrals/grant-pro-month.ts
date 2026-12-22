import "server-only";

import type { Database, SubscriptionPlan } from "@/lib/database.types";
import { isActiveProSubscription } from "@/lib/subscription-entitlement";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/service";

type ServiceClient = NonNullable<ReturnType<typeof createServiceRoleSupabaseClient>>;
type SubscriptionRow = Database["public"]["Tables"]["subscriptions"]["Row"];

function addOneMonth(from: Date): Date {
  const end = new Date(from.getTime());
  end.setMonth(end.getMonth() + 1);
  return end;
}

/**
 * Add one calendar month of Pro. Extends an active period; otherwise starts a
 * non-renewing monthly gift from now.
 */
export async function grantReferralProMonth(
  service: ServiceClient,
  userId: string,
  referralId: string,
): Promise<{ granted: boolean; capped: boolean }> {
  const { data: recorded, error: recordError } = await service.rpc("try_record_referral_grant", {
    p_user_id: userId,
    p_referral_id: referralId,
  });

  if (recordError) {
    throw new Error(recordError.message);
  }
  if (!recorded) {
    return { granted: false, capped: true };
  }

  const { data: existing, error: subError } = await service
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (subError) throw new Error(subError.message);

  const now = new Date();
  const row = existing as SubscriptionRow | null;
  const active = isActiveProSubscription(row);
  const periodEnd = row ? new Date(row.current_period_end) : now;
  const extendFrom = active && !Number.isNaN(periodEnd.getTime()) ? periodEnd : now;
  const newEnd = addOneMonth(extendFrom);
  const periodStart = active && row ? new Date(row.current_period_start) : now;
  const plan: SubscriptionPlan = active && row ? row.plan : "monthly";
  const cancelAtPeriodEnd = active && row ? row.cancel_at_period_end : true;

  const payload: Database["public"]["Tables"]["subscriptions"]["Insert"] = {
    user_id: userId,
    plan,
    status: "active",
    current_period_start: periodStart.toISOString(),
    current_period_end: newEnd.toISOString(),
    cancel_at_period_end: cancelAtPeriodEnd,
  };

  const { error: upsertError } = await service.from("subscriptions").upsert(payload, {
    onConflict: "user_id",
  });
  if (upsertError) throw new Error(upsertError.message);

  return { granted: true, capped: false };
}
