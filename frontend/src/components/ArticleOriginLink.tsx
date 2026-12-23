import type { MouseEventHandler } from "react";

import { OutboundLink } from "@/components/OutboundLink";
import { publicArticleHostname } from "@/lib/safe-url";

type Props = {
  href: string;
  className?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

/** Outbound link to the publisher’s article page, with hostname for clarity. */
export function ArticleOriginLink({ href, className = "", onClick }: Props) {
  const host = publicArticleHostname(href);
  if (!host) return null;

  return (
    <OutboundLink
      href={href}
      className={`inline-flex max-w-full flex-wrap items-center gap-x-1.5 text-xs font-medium text-accent hover:underline ${className}`.trim()}
      onClick={onClick}
    >
      <span className="font-bengali shrink-0">উৎসে পড়ুন</span>
      <span className="truncate text-zinc-500" title={host}>
        {host}
      </span>
      <span aria-hidden className="shrink-0">
        →
      </span>
    </OutboundLink>
  );
}