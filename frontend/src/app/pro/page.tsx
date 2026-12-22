"use client";

import { useState } from "react";

import { ClientErrorBoundary } from "@/components/ClientErrorBoundary";
import { FeatureMatrixTable } from "@/components/FeatureMatrixTable";
import { PaywallModal } from "@/components/PaywallModal";
import { ReferralSharePanel } from "@/components/referrals/ReferralSharePanel";
import { SubscriptionPlanCards } from "@/components/SubscriptionPlanCards";

export default function ProPage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-8 pb-4">
      <header className="mx-auto max-w-2xl space-y-3 text-center">
        <h1 className="page-title">Plans</h1>
        <p className="text-zinc-400">
          Compare Free and khatinews Pro — same trust tools, deeper archive and analytics on Pro.
          A day pass unlocks Pro for 24 hours.
        </p>
        <p>
          <a href="#refer" className="text-sm text-accent hover:underline">
            Share 1 month of free Pro
          </a>
        </p>
      </header>

      <SubscriptionPlanCards onBuyPro={() => setOpen(true)} />

      <section id="free-vs-pro" className="plans-frame space-y-3">
        <h2 className="text-sm font-medium text-zinc-400">Free vs Pro</h2>
        <FeatureMatrixTable />
      </section>

      <ClientErrorBoundary title="Referral form could not load">
        <ReferralSharePanel />
      </ClientErrorBoundary>

      <PaywallModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
