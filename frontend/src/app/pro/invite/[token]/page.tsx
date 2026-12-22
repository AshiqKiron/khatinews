import { notFound } from "next/navigation";

import { ClientErrorBoundary } from "@/components/ClientErrorBoundary";
import { ReferralInvitePanel } from "@/components/referrals/ReferralInvitePanel";
import { isReferralTokenShape } from "@/lib/referrals/token";

export const metadata = {
  title: "Claim 1 month of Pro",
  description: "A friend shared 1 free month of khatinews Pro with you.",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function ReferralInvitePage({ params }: PageProps) {
  const { token } = await params;
  if (!isReferralTokenShape(token)) notFound();

  return (
    <div className="pb-8">
      <ClientErrorBoundary title="Invite could not load">
        <ReferralInvitePanel token={token} />
      </ClientErrorBoundary>
    </div>
  );
}
