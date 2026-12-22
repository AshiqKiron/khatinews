import { NextResponse } from "next/server";

import { loadReferralInvite } from "@/lib/referrals/load-invite";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const invite = await loadReferralInvite(token);
  if (!invite) {
    return NextResponse.json({ error: "This invite link is not valid." }, { status: 404 });
  }
  return NextResponse.json(invite);
}
