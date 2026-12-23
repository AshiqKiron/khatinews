import Link from "next/link";

import { ClientErrorBoundary } from "@/components/ClientErrorBoundary";
import { MyNewsBiasDashboard } from "@/components/profile/MyNewsBiasDashboard";
import { getProAccessState } from "@/lib/subscription-access";

export const metadata = {
  title: "প্রোফাইল · আমার সংবাদ বায়াস",
  description: "এই ডিভাইসে আপনার পড়ার অভ্যাস, ফলো করা খবর, বিষয় ও ব্যক্তি।",
};

export default async function ProfilePage() {
  const pro = await getProAccessState();
  const displayName = pro.displayName ?? "khatinews পাঠক";

  return (
    <div className="dashboard-measure">
      <p className="mb-6 font-bengali text-sm text-zinc-500">
        <Link href="/" className="text-accent hover:underline">
          হোম
        </Link>
        <span aria-hidden> · </span>
        <span>প্রোফাইল</span>
      </p>
      <ClientErrorBoundary title="প্রোফাইল লোড হয়নি">
        <MyNewsBiasDashboard displayName={displayName} isPro={pro.isPro} proKnown />
      </ClientErrorBoundary>
    </div>
  );
}
