import { Suspense } from "react";

import { HomeStoryGridClient } from "@/components/HomeStoryGridClient";

export const dynamic = "force-static";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-zinc-200/60 dark:bg-zinc-800/30" />}>
      <HomeStoryGridClient />
    </Suspense>
  );
}