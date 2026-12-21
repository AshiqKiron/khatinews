"use client";

import { useEffect, useRef, useState } from "react";

import { isArticlePlaceholderSrc, STORY_IMAGE_PLACEHOLDER } from "@/lib/article-image-url";

type Props = {
  src: string;
  alt: string;
  className?: string;
  /** Above-the-fold lead photos should load immediately. */
  loading?: "lazy" | "eager";
  /** When false, a broken remote URL hides the image instead of showing {@link STORY_IMAGE_PLACEHOLDER}. */
  fallbackOnError?: boolean;
};

const frameClass =
  "bg-zinc-100 ring-1 ring-inset ring-zinc-200/80 dark:bg-zinc-800/40 dark:ring-white/10";

function frameClassForSrc(src: string): string {
  if (isArticlePlaceholderSrc(src)) {
    return "bg-zinc-100/90 ring-1 ring-inset ring-zinc-200/90 dark:bg-zinc-800/35 dark:ring-white/8";
  }
  return frameClass;
}

function isStoryPlaceholder(src: string): boolean {
  return isArticlePlaceholderSrc(src);
}

/** Remote publisher URLs — plain img avoids per-host Next image config. */
export function ArticleImage({
  src,
  alt,
  className,
  loading = "lazy",
  fallbackOnError = true,
}: Props) {
  const imgRef = useRef<HTMLImageElement>(null);
  const placeholder = isStoryPlaceholder(src);
  const [displaySrc, setDisplaySrc] = useState(src);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    placeholder ? "loaded" : "loading",
  );

  useEffect(() => {
    setDisplaySrc(src);
    if (isStoryPlaceholder(src)) {
      setStatus("loaded");
      return;
    }
    setStatus("loading");
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setStatus("loaded");
    }
  }, [src]);

  const imgClass = className
    ? `${frameClassForSrc(displaySrc)} ${className}`
    : frameClassForSrc(displaySrc);
  const showLoader = status === "loading";

  if (status === "error" && !fallbackOnError) {
    return null;
  }

  return (
    <span className="relative block overflow-hidden">
      {showLoader ? (
        <span
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-zinc-900/80 ring-1 ring-inset ring-black/10 dark:bg-neutral-950/90 dark:ring-white/10"
          aria-hidden="true"
        >
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-zinc-600 border-t-sky-500" />
          <span className="font-bengali text-[11px] text-zinc-500">ছবি লোড হচ্ছে…</span>
        </span>
      ) : null}
      {showLoader ? (
        <span className="sr-only" role="status" aria-live="polite">
          Image loading
        </span>
      ) : null}
      <img
        ref={imgRef}
        src={displaySrc}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={loading === "eager" ? "high" : "auto"}
        referrerPolicy={isStoryPlaceholder(displaySrc) ? "no-referrer" : "strict-origin-when-cross-origin"}
        onLoad={() => setStatus("loaded")}
        onError={() => {
          if (!isStoryPlaceholder(displaySrc)) {
            if (fallbackOnError) {
              setDisplaySrc(STORY_IMAGE_PLACEHOLDER);
              setStatus("loaded");
            } else {
              setStatus("error");
            }
            return;
          }
          setStatus("error");
        }}
        className={`${imgClass} ${
          showLoader ? "opacity-0" : "opacity-100 transition-opacity duration-300 ease-out"
        }`}
      />
    </span>
  );
}