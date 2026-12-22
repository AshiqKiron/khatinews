import type { ReferralStatus } from "@/lib/database.types";

export type ReferralHistoryStatus = ReferralStatus;

export type ReferralHistoryItem = {
  id: string;
  recipientEmail: string;
  status: ReferralHistoryStatus;
  createdAt: string;
  acceptedAt: string | null;
};

export type ReferralShareState = {
  senderName: string;
  monthsEarned: number;
  monthsRemaining: number;
  pendingCount: number;
  referrals: ReferralHistoryItem[];
  emailDeliveryConfigured: boolean;
};

export type ReferralInvitePreview = {
  senderName: string;
  status: ReferralHistoryStatus;
  expiresAt: string;
};

export type SendReferralResult = {
  referral: ReferralHistoryItem;
  emailSent: boolean;
  inviteUrl: string;
};
