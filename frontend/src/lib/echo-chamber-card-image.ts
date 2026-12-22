import { existsSync } from "node:fs";
import path from "node:path";

import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";

import {
  ECHO_CHAMBER_BAND_LABEL_BN,
  ECHO_CHAMBER_BAND_LABEL_EN,
  echoChamberOwnerWhyEn,
  echoChamberSkippedWhyEn,
  type EchoChamberBand,
  type EchoChamberShareSnapshot,
} from "@/lib/echo-chamber";
import { STORY_SHARE_CARD_SIZE } from "@/lib/story-share-card";

const FONT_FAMILY = "Noto Sans Bengali";
const FONT_FILES = {
  regular: "NotoSansBengali-Regular.ttf",
  bold: "NotoSansBengali-Bold.ttf",
} as const;

const WIDTH = STORY_SHARE_CARD_SIZE.width;
const HEIGHT = STORY_SHARE_CARD_SIZE.height;
const PAD = 72;

const BAND_ACCENT: Record<EchoChamberBand, string> = {
  narrow: "#fb7185",
  mixed: "#fbbf24",
  wide: "#34d399",
};

function fontFile(name: string): string {
  const candidates = [
    path.join(process.cwd(), "assets/fonts", name),
    path.join(process.cwd(), "frontend/assets/fonts", name),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0]!;
}

let fontsReady = false;

function ensureFonts(): void {
  if (fontsReady) return;
  const regular = fontFile(FONT_FILES.regular);
  const bold = fontFile(FONT_FILES.bold);
  if (!existsSync(regular) || !existsSync(bold)) {
    throw new Error("Noto Sans Bengali fonts are missing");
  }
  GlobalFonts.registerFromPath(regular, FONT_FAMILY);
  GlobalFonts.registerFromPath(bold, FONT_FAMILY);
  fontsReady = true;
}

function setFont(ctx: SKRSContext2D, weight: 400 | 700, size: number): void {
  ctx.font = `${weight} ${size}px "${FONT_FAMILY}"`;
}

function wrapLines(ctx: SKRSContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = "";
    for (const word of words) {
      const trial = current ? `${current} ${word}` : word;
      if (ctx.measureText(trial).width <= maxWidth) {
        current = trial;
        continue;
      }
      if (current) lines.push(current);
      current = word;
    }
    if (current) lines.push(current);
  }
  return lines;
}

function paintBackground(ctx: SKRSContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#020617");
  gradient.addColorStop(0.55, "#0f172a");
  gradient.addColorStop(1, "#1e3a5f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function paintCard(ctx: SKRSContext2D, snapshot: EchoChamberShareSnapshot): void {
  paintBackground(ctx);
  const accent = BAND_ACCENT[snapshot.band];
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(PAD, PAD, 132, 8, 4);
  ctx.fill();

  let y = PAD + 36;
  setFont(ctx, 700, 28);
  ctx.fillStyle = accent;
  ctx.fillText("ইকো চেম্বার", PAD, y);
  y += 36;
  setFont(ctx, 400, 22);
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("Echo chamber score", PAD, y);

  y += 56;
  setFont(ctx, 700, 180);
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(String(snapshot.score), PAD, y);

  y += 200;
  setFont(ctx, 700, 42);
  ctx.fillStyle = accent;
  ctx.fillText(ECHO_CHAMBER_BAND_LABEL_EN[snapshot.band].toUpperCase(), PAD, y);
  y += 52;
  setFont(ctx, 400, 32);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(ECHO_CHAMBER_BAND_LABEL_BN[snapshot.band], PAD, y);

  const why: string[] = [];
  if (snapshot.ownerLabel && snapshot.ownerPct !== undefined) {
    why.push(
      echoChamberOwnerWhyEn({
        key: snapshot.ownerLabel,
        label: snapshot.ownerLabel,
        url: null,
        count: 0,
        pct: snapshot.ownerPct,
      }),
    );
  }
  const skipped = echoChamberSkippedWhyEn(snapshot.skipped);
  if (skipped) why.push(skipped);

  y += 56;
  const maxWidth = WIDTH - PAD * 2;
  setFont(ctx, 400, 28);
  ctx.fillStyle = "#cbd5e1";
  const body =
    why.length > 0
      ? why.join(" ")
      : "One number from unique outlets, owners, missing perspectives, and factuality mix.";
  for (const line of wrapLines(ctx, body, maxWidth).slice(0, 6)) {
    ctx.fillText(line, PAD, y);
    y += 42;
  }

  setFont(ctx, 400, 24);
  ctx.fillStyle = "#64748b";
  ctx.fillText("khatinews.com", PAD, HEIGHT - PAD - 24);
}

/** Square PNG for the echo chamber share card. */
export async function renderEchoChamberShareCard(
  snapshot: EchoChamberShareSnapshot,
): Promise<Response> {
  ensureFonts();
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  paintCard(ctx, snapshot);
  const png = await canvas.encode("png");
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
