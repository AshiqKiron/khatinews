import { BD_SOURCES, type NewsSource } from "@/lib/demo-data";
import { type Perspective } from "@/lib/perspectives";
import type { SourceBias } from "@/lib/api";
import { inferGovernmentPerspective } from "@/lib/spectrum-matcher";

export {
  inferGovernmentPerspective,
  INTERNATIONAL_SOURCE_NAMES,
  isInternationalSourceName,
} from "@/lib/spectrum-matcher";

const SOURCE_BY_ID = new Map(BD_SOURCES.map((s) => [s.id, s]));

export type SourcePerspectiveLookup = {
  bySourceId: Map<string, Perspective>;
  bySourceName: Map<string, Perspective>;
};

export function perspectiveForKnownSource(source: NewsSource): Perspective {
  return source.perspective;
}

/**
 * Origin overlay only. Do not use this to paint a newspaper as for or against government.
 */
export function perspectiveFromNameAndBias(
  sourceName: string | null | undefined,
  _biasScore?: number | null,
): Perspective {
  void sourceName;
  void _biasScore;
  return "neutral";
}

export function buildSourcePerspectiveLookup(sources: SourceBias[]): SourcePerspectiveLookup {
  const bySourceId = new Map<string, Perspective>();
  const bySourceName = new Map<string, Perspective>();
  for (const row of sources) {
    const perspective = perspectiveFromNameAndBias(row.name);
    bySourceId.set(String(row.source_id), perspective);
    bySourceName.set(row.name, perspective);
  }
  return { bySourceId, bySourceName };
}

export function resolveSourceById(sourceId: string): NewsSource | undefined {
  return SOURCE_BY_ID.get(sourceId);
}

export type ArticlePerspectiveOverrides = {
  perspective?: Perspective;
  sourceName?: string;
  headline?: string;
  excerpt?: string;
  topicId?: string;
};

export function resolveArticlePerspective(
  sourceId: string,
  overrides?: ArticlePerspectiveOverrides,
  lookup?: SourcePerspectiveLookup,
): Perspective {
  void lookup;
  void sourceId;
  if (overrides?.topicId && overrides.topicId !== "politics") {
    return "neutral";
  }
  const stored = overrides?.perspective;
  if (stored === "establishment" || stored === "opposition") {
    return stored;
  }
  const inferred = inferGovernmentPerspective(overrides?.headline ?? "", overrides?.excerpt);
  if (inferred !== "neutral") return inferred;
  if (stored && stored !== "international") return stored;
  return "neutral";
}
