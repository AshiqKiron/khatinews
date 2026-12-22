import { NextResponse } from "next/server";

import { rejectCrossOriginMutation } from "@/lib/api-route-guard";
import { parseSendReferralBody } from "@/lib/referrals/input";
import { listReferralsForUser } from "@/lib/referrals/list-referrals";
import { sendReferralInvite } from "@/lib/referrals/send-referral";
import { referralSiteOrigin } from "@/lib/referrals/site-origin";
import { getProAccessState } from "@/lib/subscription-access";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Auth is not configured." }, { status: 503 });
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const pro = await getProAccessState();
  try {
    const state = await listReferralsForUser({
      userId: user.id,
      displayName: pro.displayName,
    });
    if (!state) {
      return NextResponse.json({ error: "Referrals are not configured." }, { status: 503 });
    }
    return NextResponse.json(state);
  } catch {
    return NextResponse.json({ error: "Could not load referrals." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOriginMutation(request);
  if (crossOrigin) return crossOrigin;

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Auth is not configured." }, { status: 503 });
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = parseSendReferralBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.message }, { status: 400 });
  }

  const result = await sendReferralInvite({
    referrerId: user.id,
    referrerEmail: user.email ? user.email.trim().toLowerCase() : null,
    senderName: parsed.senderName,
    recipientEmail: parsed.recipientEmail,
    origin: referralSiteOrigin(request.url),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    referral: result.referral,
    emailSent: result.emailSent,
    inviteUrl: result.inviteUrl,
  });
}
