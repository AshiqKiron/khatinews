import { getSourceById } from "@/lib/demo-data";
import type { Story } from "@/lib/demo-data";

type Props = {
  story: Story;
  maxVisible?: number;
};

function sourceInitial(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const first = trimmed.charAt(0);
  return /[A-Za-z0-9]/.test(first) ? first.toUpperCase() : first;
}

function sourceLabelForArticle(sourceId: string, sourceName?: string): string {
  if (sourceName?.trim()) return sourceName.trim();
  return getSourceById(sourceId)?.name ?? sourceId;
}

export function StorySourceAvatarStack({ story, maxVisible = 3 }: Props) {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const article of story.articles) {
    const label = sourceLabelForArticle(article.sourceId, article.sourceName);
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    labels.push(label);
  }

  if (labels.length === 0) return null;

  const visible = labels.slice(0, maxVisible);
  const overflow = labels.length - visible.length;

  return (
    <div className="flex items-center">
      <ul className="flex -space-x-2">
        {visible.map((label) => (
          <li key={label}>
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-zinc-200 text-[11px] font-semibold text-zinc-700 dark:border-ink-900 dark:bg-zinc-700 dark:text-zinc-100"
              title={label}
            >
              {sourceInitial(label)}
            </span>
          </li>
        ))}
      </ul>
      <span className="ml-2 text-xs font-medium tabular-nums text-zinc-500">
        +{overflow > 0 ? overflow : 0}
      </span>
    </div>
  );
}