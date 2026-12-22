"use client";

import type { ArticleWithSource } from "@/lib/coverage";
import { analyzeUnnamedSource, unnamedSourceCountBn } from "@/lib/unnamed-source";

type Props = {
  articles: ArticleWithSource[];
  isPro: boolean;
  proKnown: boolean;
};

/** Story-page count for every reader. Which papers hid the name renders only for a registered Pro account. */
export function UnnamedSourceReveal({ articles, isPro, proKnown }: Props) {
  const analysis = analyzeUnnamedSource(
    articles.map((article) => ({
      sourceName: article.sourceName,
      headline: article.headline,
      excerpt: article.excerpt,
    })),
  );
  if (!analysis) return null;

  const countBn = unnamedSourceCountBn(analysis);
  const showNames = proKnown && isPro;

  return (
    <section
      className="rounded-lg border border-teal-300/80 bg-teal-50 px-3 py-2.5 dark:border-teal-400/35 dark:bg-teal-500/10"
      aria-label="নামহীন সূত্র"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-200">
        <span className="font-bengali normal-case tracking-normal text-sm font-semibold">
          নামহীন সূত্র
        </span>
      </p>
      <p className="mt-1 font-bengali font-display text-lg leading-snug tracking-tight text-teal-950 dark:text-teal-50">
        {countBn}
      </p>

      {showNames ? (
        <div className="mt-2.5 space-y-2.5 border-t border-teal-200/90 pt-2.5 dark:border-teal-300/20">
          <OutletGroup labelBn="নাম লুকিয়েছে" outlets={analysis.hidName} />
          {analysis.printedName.length > 0 ? (
            <OutletGroup labelBn="নাম ছাপিয়েছে" outlets={analysis.printedName} />
          ) : (
            <p className="font-bengali text-sm leading-snug text-teal-950 dark:text-teal-50">
              কোনো আউটলেট নাম ছাপেনি।
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}

function OutletGroup({
  labelBn,
  outlets,
}: {
  labelBn: string;
  outlets: string[];
}) {
  return (
    <div>
      <p className="font-bengali text-sm font-semibold leading-snug text-teal-800 dark:text-teal-200">
        {labelBn}
      </p>
      <ul className="mt-1 space-y-0.5">
        {outlets.map((outlet) => (
          <li key={outlet} className="text-sm leading-snug text-teal-950 dark:text-teal-50">
            {outlet}
          </li>
        ))}
      </ul>
    </div>
  );
}
