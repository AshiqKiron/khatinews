import type { ReactNode } from "react";

import { formatIntegerBn } from "@/lib/bn-numerals";

export type ProfileNavItem = {
  id: string;
  labelBn: string;
};

type SectionProps = {
  id: string;
  index: number;
  titleBn: string;
  blurbBn?: string;
  children: ReactNode;
};

export function ProfilePageSection({ id, index, titleBn, blurbBn, children }: SectionProps) {
  const headingId = `${id}-heading`;
  const indexLabel = formatIntegerBn(index).padStart(2, "০");

  return (
    <section id={id} className="scroll-mt-24 space-y-5" aria-labelledby={headingId}>
      <header className="space-y-1 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <p className="font-bengali text-[11px] font-semibold tabular-nums tracking-widest text-zinc-500">
          {indexLabel}
        </p>
        <h2
          id={headingId}
          className="font-bengali text-lg font-semibold text-zinc-900 dark:text-zinc-50 sm:text-xl"
        >
          {titleBn}
        </h2>
        {blurbBn ? (
          <p className="font-bengali pt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {blurbBn}
          </p>
        ) : null}
      </header>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

type NavProps = {
  items: ProfileNavItem[];
};

export function ProfileSectionNav({ items }: NavProps) {
  return (
    <nav aria-label="প্রোফাইলের অংশ">
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="inline-flex items-center rounded-full border border-zinc-300 bg-white px-3 py-1.5 font-bengali text-xs font-medium text-zinc-800 transition hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-ink-900/60 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
            >
              {item.labelBn}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
