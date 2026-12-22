"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { AuthNav } from "@/components/auth/AuthNav";
import { HeaderBanglaDate } from "@/components/HeaderBanglaDate";
import { HomeEditorialTopicNav } from "@/components/HomeEditorialTopicNav";
import { HeaderSearchLink } from "@/components/HeaderSearchLink";
import { ThemeToggle } from "@/components/ThemeToggle";
import { adminSurfacePath, isAdminAppSurface } from "@/lib/admin-host";

export function SiteHeader() {
  const pathname = usePathname();
  const host = typeof window !== "undefined" ? window.location.hostname : undefined;
  const admin = isAdminAppSurface(pathname, host);

  if (admin) {
    return (
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-ink-900/95 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-neutral-700 dark:bg-ink-900/90">
        <div className="site-shell flex items-center justify-between gap-3 py-3 sm:py-4">
          <Link
            href={adminSurfacePath("", host)}
            className="font-display text-lg tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-xl"
          >
            khatinews<span className="text-accent">.</span>com
            <span className="ml-2 text-sm font-normal text-zinc-500">Admin</span>
          </Link>
          <AuthNav />
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 bg-ink-900 pt-[env(safe-area-inset-top)]">
      <h2 className="sr-only">Site navigation</h2>

      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <div className="border-b border-zinc-200/80 bg-ink-900 dark:border-neutral-700">
        <div className="site-shell flex flex-wrap items-center justify-between gap-x-2 gap-y-2 py-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-6 sm:py-5">
          <div className="hidden min-w-0 sm:flex sm:items-center sm:justify-start">
            <HeaderBanglaDate className="max-w-full text-[11px] leading-snug text-zinc-600 sm:text-sm dark:text-zinc-300" />
          </div>

          <Link
            href="/"
            className="shrink-0 sm:col-start-2 sm:justify-self-center"
            aria-label="khatinews home"
          >
            <span className="masthead-logo inline-block whitespace-nowrap font-display text-xl font-bold leading-none tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
              khatinews
            </span>
          </Link>

          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:col-start-3 sm:justify-self-end sm:gap-3">
            <AuthNav />
            <HeaderSearchLink />
            <ThemeToggle />
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <HomeEditorialTopicNav />
      </Suspense>
    </header>
  );
}