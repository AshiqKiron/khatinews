"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

import { AuthNav } from "@/components/auth/AuthNav";
import { HeaderBanglaDate } from "@/components/HeaderBanglaDate";
import { HeaderJustInTicker } from "@/components/HeaderJustInTicker";
import { HomeEditorialTopicNav } from "@/components/HomeEditorialTopicNav";
import { adminSurfacePath, isAdminAppSurface } from "@/lib/admin-host";

const MENU_LINKS = [
  { href: "/browse", label: "Browse" },
  { href: "/blindspot", label: "Blindspot" },
  { href: "/about", label: "About" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pro", label: "Pro" },
] as const;

function SearchIcon(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      className={props.className}
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3-3" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={props.className} aria-hidden>
      <path d="M4 7h16v1.5H4V7zm0 5h16v1.5H4V12zm0 5h16V18.5H4V17z" />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const host = typeof window !== "undefined" ? window.location.hostname : undefined;
  const admin = isAdminAppSurface(pathname, host);
  const [menuOpen, setMenuOpen] = useState(false);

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

      <div className="just-in-bar">
        <div className="site-shell flex items-stretch gap-3 py-2 sm:gap-4">
          <p className="just-in-label shrink-0 font-ui text-[11px] font-bold uppercase tracking-[0.2em] text-white sm:text-xs">
            Just in
          </p>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <HeaderJustInTicker />
          </div>
        </div>
      </div>

      <div className="border-b border-zinc-200/80 bg-ink-900 dark:border-neutral-700">
        <div className="site-shell grid grid-cols-[auto_1fr_auto] items-center gap-3 py-4 sm:gap-6 sm:py-5">
          <div className="relative flex min-w-0 items-center">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-md px-1 py-1 text-sm font-medium text-zinc-800 transition hover:text-accent dark:text-zinc-100"
              aria-expanded={menuOpen}
              aria-controls="site-menu-panel"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MenuIcon className="h-5 w-5" />
              <span className="hidden sm:inline">Menu</span>
            </button>
            {menuOpen ? (
              <div
                id="site-menu-panel"
                className="absolute left-0 top-full z-50 mt-2 w-56 rounded-lg border border-zinc-200 bg-white py-2 shadow-lg dark:border-neutral-600 dark:bg-ink-900"
              >
                <nav aria-label="Menu">
                  <ul>
                    {MENU_LINKS.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="block px-4 py-2 text-sm text-zinc-800 hover:bg-zinc-50 dark:text-zinc-100 dark:hover:bg-zinc-800"
                          onClick={() => setMenuOpen(false)}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
                <div className="border-t border-zinc-200 px-3 pt-2 dark:border-neutral-700">
                  <AuthNav />
                </div>
              </div>
            ) : null}
          </div>

          <Link
            href="/"
            className="justify-self-center text-center transition-opacity hover:opacity-90"
          >
            <span className="masthead-logo font-bengali-serif text-2xl leading-none tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
              খাঁটি{" "}
              <span className="font-display text-[0.85em] font-bold tracking-[0.12em] text-zinc-900 dark:text-zinc-50">
                NEWS
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center justify-end gap-3 sm:gap-4">
            <HeaderBanglaDate className="hidden text-sm text-zinc-600 sm:block dark:text-zinc-300" />
            <Link
              href="/browse"
              className="inline-flex rounded-md p-1 text-zinc-700 transition hover:text-accent dark:text-zinc-200"
              aria-label="Browse stories"
            >
              <SearchIcon className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <HomeEditorialTopicNav />
      </Suspense>
    </header>
  );
}