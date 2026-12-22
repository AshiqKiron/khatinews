import { NextResponse } from "next/server";

import { renderEchoChamberShareCard } from "@/lib/echo-chamber-card-image";
import { parseEchoChamberShareSearchParams } from "@/lib/echo-chamber";

export const runtime = "nodejs";

/** Public square card for an echo chamber score snapshot. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const snapshot = parseEchoChamberShareSearchParams(url.searchParams);
  if (!snapshot) {
    return NextResponse.json({ error: "invalid_snapshot" }, { status: 400 });
  }

  const image = await renderEchoChamberShareCard(snapshot);
  image.headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  return image;
}
