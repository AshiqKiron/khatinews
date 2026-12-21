"use client";

import { usePathname } from "next/navigation";

import { isAdminAppSurface } from "@/lib/admin-host";

export function MobileNav() {
  const pathname = usePathname();
  const host = typeof window !== "undefined" ? window.location.hostname : undefined;
  if (isAdminAppSurface(pathname, host)) {
    return null;
  }

  return null;
}