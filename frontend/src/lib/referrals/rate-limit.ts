import "server-only";

const SEND_WINDOW_MS = 15 * 60 * 1000;
const SEND_MAX_PER_WINDOW = 8;

type Bucket = { count: number; windowStart: number };

const sendBuckets = new Map<string, Bucket>();

/** Per-user sliding window (best-effort on a single serverless instance). */
export function consumeReferralSendAttempt(userId: string): boolean {
  const now = Date.now();
  const existing = sendBuckets.get(userId);
  if (!existing || now - existing.windowStart > SEND_WINDOW_MS) {
    sendBuckets.set(userId, { count: 1, windowStart: now });
    return true;
  }
  if (existing.count >= SEND_MAX_PER_WINDOW) {
    return false;
  }
  existing.count += 1;
  return true;
}
