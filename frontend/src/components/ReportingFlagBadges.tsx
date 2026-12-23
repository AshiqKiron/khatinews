import {
  REPORTING_TONE_META,
  reportingFlagsForArticle,
} from "@/lib/reporting-spectrum";
import type { StoryArticle } from "@/lib/demo-data";

type Props = {
  article: Pick<StoryArticle, "headline" | "excerpt" | "sourceId" | "sourceName" | "isRumor">;
};

/** Bangla chips for unverified / unnamed / sensational. Renders nothing when none match. */
export function ReportingFlagBadges({ article }: Props) {
  const flags = reportingFlagsForArticle(article);
  if (flags.length === 0) return null;

  return (
    <>
      {flags.map((flag) => {
        const copy = REPORTING_TONE_META[flag];
        return (
          <span
            key={flag}
            className="rounded-full px-2 py-0.5 font-bengali text-[10px] font-medium leading-none"
            style={{ backgroundColor: `${copy.color}28`, color: copy.color }}
            title={copy.labelEn}
          >
            {copy.labelBn}
          </span>
        );
      })}
    </>
  );
}
