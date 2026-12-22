"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ThemeToggle } from "@/components/ThemeToggle";
import { isAdminAppSurface } from "@/lib/admin-host";

const SOCIAL = [
  { href: "https://instagram.com", label: "Instagram", glyph: "IG" },
  { href: "https://linkedin.com", label: "LinkedIn", glyph: "in" },
  { href: "https://youtube.com", label: "YouTube", glyph: "▶" },
  { href: "https://x.com", label: "X", glyph: "𝕏" },
  { href: "https://reddit.com", label: "Reddit", glyph: "r" },
] as const;

export function SiteFooter() {
  const pathname = usePathname();
  const host = typeof window !== "undefined" ? window.location.hostname : undefined;
  if (isAdminAppSurface(pathname, host)) {
    return null;
  }

  const year = new Date().getFullYear();

  return (
    <footer className="site-editorial-footer mt-20 pb-8">
      <div className="site-shell">
        <hr className="editorial-footer-rule" />
        <div className="flex justify-center py-10">
          <Link href="/" className="text-center transition-opacity hover:opacity-90">
            <span className="font-bengali-serif text-xl tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-2xl">
              খাঁটি{" "}
              <span className="font-display text-[0.85em] font-bold tracking-[0.12em]">NEWS</span>
            </span>
          </Link>
        </div>
        <hr className="editorial-footer-rule" />
        <div className="flex flex-col gap-4 py-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between dark:text-zinc-400">
          <p className="inline-flex items-center gap-2">
            <ThemeToggle />
            <span>
              Copyright © {year} — Khati News — All rights reserved
            </span>
          </p>
          <ul className="flex flex-wrap items-center gap-3 sm:gap-4">
            {SOCIAL.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-300 text-[11px] font-semibold text-zinc-700 transition hover:border-accent hover:text-accent dark:border-neutral-600 dark:text-zinc-200"
                  aria-label={item.label}
                  title={item.label}
                >
                  {item.glyph}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <nav className="sr-only" aria-label="Footer">
          <Link href="/browse">Browse</Link>
          <Link href="/blindspot">Blindspot</Link>
          <Link href="/about">About</Link>
          <Link href="/pro">Pro</Link>
          <Link href="/pro#refer">Refer a friend</Link>
        </nav>
      </div>
    </footer>
  );
}