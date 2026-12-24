/** Parse admin ingest run `error` strings for readable history UI. */

export type IngestRunErrorPart = {
  label: string | null;
  message: string;
};

const MOZILLA_DOC_SUFFIX =
  /\s+For more information check:\s*https?:\/\/developer\.mozilla\.org[^\s]*/i;

export function shortenIngestErrorMessage(message: string): string {
  let m = message.trim().replace(MOZILLA_DOC_SUFFIX, "");
  const clientErr = m.match(/Client error '([^']+)'/);
  if (clientErr) {
    return clientErr[1] ?? m;
  }
  m = m.replace(/\s+for url 'https?:\/\/[^']+'/i, "");
  m = m.replace(/https?:\/\/[^\s')]+/g, (url) => {
    try {
      const u = new URL(url);
      const path =
        u.pathname.length > 28 ? `${u.pathname.slice(0, 28)}…` : u.pathname;
      const search = u.search ? "…" : "";
      return `${u.hostname}${path}${search}`;
    } catch {
      return url.length > 52 ? `${url.slice(0, 52)}…` : url;
    }
  });
  return m.replace(/\s+/g, " ").trim();
}

function splitLabeledChunk(chunk: string): IngestRunErrorPart {
  const colon = chunk.indexOf(": ");
  if (colon > 0 && colon < 96) {
    return {
      label: chunk.slice(0, colon).trim(),
      message: chunk.slice(colon + 2).trim(),
    };
  }
  return { label: null, message: chunk.trim() };
}

/** Split stored run errors (feed list, abort notes, or a single crash line). */
export function parseIngestRunErrorParts(error: string): IngestRunErrorPart[] {
  const trimmed = error.trim();
  if (!trimmed) return [];

  if (trimmed.includes("; ")) {
    return trimmed.split("; ").map(splitLabeledChunk).filter((p) => p.message.length > 0);
  }

  if (trimmed.includes(" — ")) {
    return trimmed
      .split(" — ")
      .map((segment) => segment.trim())
      .filter(Boolean)
      .map((segment) => {
        if (/^Aborted after /i.test(segment)) {
          return { label: "Progress", message: segment };
        }
        if (segment.includes("; ")) {
          return parseIngestRunErrorParts(segment);
        }
        return splitLabeledChunk(segment);
      })
      .flat();
  }

  return [splitLabeledChunk(trimmed)];
}

export function ingestRunErrorSummary(error: string): string {
  const parts = parseIngestRunErrorParts(error);
  if (parts.length === 0) return "Error details";

  if (parts.length === 1) {
    const part = parts[0];
    const short = shortenIngestErrorMessage(part.message);
    if (part.label) return `${part.label}: ${short}`;
    return short.length > 140 ? `${short.slice(0, 137)}…` : short;
  }

  const named = parts.filter((p) => p.label);
  if (named.length === parts.length && named.length <= 2) {
    return named
      .map((p) => `${p.label}: ${shortenIngestErrorMessage(p.message)}`)
      .join(" · ");
  }

  return `${parts.length} issues — expand for details`;
}