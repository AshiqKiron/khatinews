/** 1 month of Pro per successful referral, capped at 12 months per person. */

export const REFERRAL_MONTHS_PER_SUCCESS = 1;
export const REFERRAL_MAX_FREE_MONTHS = 12;
export const REFERRAL_INVITE_TTL_DAYS = 30;
export const REFERRAL_TOKEN_BYTES = 32;
export const REFERRAL_MAX_PENDING = 12;

export const REFERRAL_INVITE_PATH = "/pro/invite" as const;
export const REFERRAL_SHARE_PATH = "/pro" as const;
export const REFERRAL_SHARE_HASH = "refer" as const;
