import {
  MAX_DISPLAY_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  normalizeEmail,
  normalizedDisplayName,
  validateDisplayName,
} from "@/lib/auth-input";

export type ReferralInputValidation = { ok: true } | { ok: false; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateReferralSenderName(name: string): ReferralInputValidation {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, message: "Enter your name so your recipient knows who it's from." };
  if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
    return { ok: false, message: `Name must be under ${MAX_DISPLAY_NAME_LENGTH} characters.` };
  }
  const displayCheck = validateDisplayName(trimmed);
  if (!displayCheck.ok) return displayCheck;
  return { ok: true };
}

export function validateReferralRecipientEmail(email: string): ReferralInputValidation {
  const normalized = normalizeEmail(email);
  if (!normalized) return { ok: false, message: "Enter your friend's email." };
  if (normalized.length > MAX_EMAIL_LENGTH) return { ok: false, message: "Email is too long." };
  if (!EMAIL_PATTERN.test(normalized)) return { ok: false, message: "Enter a valid email address." };
  return { ok: true };
}

export function parseSendReferralBody(body: unknown):
  | { ok: true; senderName: string; recipientEmail: string }
  | { ok: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Invalid request." };
  }
  const record = body as Record<string, unknown>;
  const senderNameRaw = typeof record.senderName === "string" ? record.senderName : "";
  const recipientEmailRaw = typeof record.recipientEmail === "string" ? record.recipientEmail : "";

  const nameCheck = validateReferralSenderName(senderNameRaw);
  if (!nameCheck.ok) return nameCheck;
  const emailCheck = validateReferralRecipientEmail(recipientEmailRaw);
  if (!emailCheck.ok) return emailCheck;

  return {
    ok: true,
    senderName: normalizedDisplayName(senderNameRaw),
    recipientEmail: normalizeEmail(recipientEmailRaw),
  };
}

export function parseClaimReferralBody(body: unknown): { ok: true; token: string } | { ok: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Invalid request." };
  }
  const token = typeof (body as { token?: unknown }).token === "string" ? (body as { token: string }).token.trim() : "";
  if (!token) return { ok: false, message: "Missing invite token." };
  return { ok: true, token };
}
