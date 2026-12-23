import spectrumTags from "@/lib/spectrum-tags.json";

export type Perspective = "neutral" | "establishment" | "opposition" | "international";

export type Factuality = "high" | "mixed" | "low";

const STANCE = spectrumTags.political_stance;
const OVERLAY = spectrumTags.source_overlay.international_outlet;

export const PERSPECTIVE_META: Record<
  Perspective,
  {
    labelEn: string;
    labelBn: string;
    shortLabelBn: string;
    /** Short English name on political coverage tabs. */
    spectrumTabEn: string;
    color: string;
    order: number;
  }
> = {
  establishment: {
    labelEn: STANCE.favourable_to_government.label_en,
    labelBn: STANCE.favourable_to_government.label_bn,
    shortLabelBn: "ইতিবাচক",
    spectrumTabEn: STANCE.favourable_to_government.label_en,
    color: "#6B94C8",
    order: 0,
  },
  opposition: {
    labelEn: STANCE.critical_of_government.label_en,
    labelBn: STANCE.critical_of_government.label_bn,
    shortLabelBn: "সমালোচনা",
    spectrumTabEn: STANCE.critical_of_government.label_en,
    color: "#C48888",
    order: 1,
  },
  neutral: {
    labelEn: STANCE.no_clear_lean.label_en,
    labelBn: STANCE.no_clear_lean.label_bn,
    shortLabelBn: "ঝোঁক নেই",
    spectrumTabEn: STANCE.no_clear_lean.label_en,
    color: "#787880",
    order: 2,
  },
  international: {
    labelEn: OVERLAY.label_en,
    labelBn: OVERLAY.label_bn,
    shortLabelBn: "আন্তর্জাতিক",
    spectrumTabEn: OVERLAY.label_en,
    color: "#5BA8A0",
    order: 3,
  },
};

/** Political stories use a government axis. Other topics use the reporting spectrum. */
export type CoverageSpectrumMode = "government" | "reporting";

export type SpectrumCopy = {
  labelEn: string;
  labelBn: string;
  shortLabelEn: string;
  shortLabelBn: string;
};

/** Favourable → critical → no clear lean. International is an overlay, not a stance bucket. */
export const GOVERNMENT_SPECTRUM_ORDER: Perspective[] = [
  "establishment",
  "opposition",
  "neutral",
];

export type GovernmentCoverageBarPerspective = "opposition" | "neutral" | "establishment";

/** Coverage bar (left → right): critical → mixed → gov-leaning. */
export const GOVERNMENT_COVERAGE_BAR_ORDER: GovernmentCoverageBarPerspective[] = [
  "opposition",
  "neutral",
  "establishment",
];

const GOVERNMENT_SPECTRUM: Record<Perspective, SpectrumCopy> = {
  establishment: {
    labelEn: STANCE.favourable_to_government.label_en,
    labelBn: STANCE.favourable_to_government.label_bn,
    shortLabelEn: "Favourable",
    shortLabelBn: "ইতিবাচক",
  },
  opposition: {
    labelEn: STANCE.critical_of_government.label_en,
    labelBn: STANCE.critical_of_government.label_bn,
    shortLabelEn: "Critical",
    shortLabelBn: "সমালোচনা",
  },
  neutral: {
    labelEn: STANCE.no_clear_lean.label_en,
    labelBn: STANCE.no_clear_lean.label_bn,
    shortLabelEn: "No lean",
    shortLabelBn: "ঝোঁক নেই",
  },
  international: {
    labelEn: OVERLAY.label_en,
    labelBn: OVERLAY.label_bn,
    shortLabelEn: "International",
    shortLabelBn: "আন্তর্জাতিক",
  },
};

export function spectrumOrder(mode: "government"): Perspective[] {
  void mode;
  return GOVERNMENT_SPECTRUM_ORDER;
}

export function spectrumCopy(perspective: Perspective, mode: "government"): SpectrumCopy {
  void mode;
  return GOVERNMENT_SPECTRUM[perspective];
}

/** Short labels on the political coverage spectrum bar. */
const COVERAGE_BAR_GOVERNMENT: Record<
  "establishment" | "opposition" | "neutral",
  SpectrumCopy
> = {
  opposition: {
    labelEn: "Critical of Gov",
    labelBn: "সরকারবিরোধী ঝোঁক",
    shortLabelEn: "Critical",
    shortLabelBn: "সরকারবিরোধী",
  },
  neutral: {
    labelEn: "Mixed",
    labelBn: "মিশ্র",
    shortLabelEn: "Mixed",
    shortLabelBn: "মিশ্র",
  },
  establishment: {
    labelEn: "Gov-leaning",
    labelBn: "সরকার-ঘেঁষা",
    shortLabelEn: "Gov-lean",
    shortLabelBn: "সরকার-ঘেঁষা",
  },
};

export function coverageBarSpectrumCopy(perspective: GovernmentCoverageBarPerspective): SpectrumCopy {
  return COVERAGE_BAR_GOVERNMENT[perspective];
}

const SPECTRUM_SORT_ORDER: Perspective[] = [...GOVERNMENT_SPECTRUM_ORDER, "international"];

export function compareSpectrumOrder(
  a: Perspective,
  b: Perspective,
  mode: "government",
): number {
  void mode;
  return SPECTRUM_SORT_ORDER.indexOf(a) - SPECTRUM_SORT_ORDER.indexOf(b);
}

const SEGMENT_FILL_MIX_TARGET = "#141418";
/** Darken accent colors for small-label segments (coverage bar, chips). */
const SEGMENT_FILL_MIX_WEIGHT = 0.48;

function parseHexRgb(hex: string): [number, number, number] | null {
  const normalized = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

function mixHexRgb(hex: string, targetHex: string, weight: number): string {
  const base = parseHexRgb(hex);
  const target = parseHexRgb(targetHex);
  if (!base || !target) return hex;
  const channels = base.map((channel, index) =>
    Math.round(channel * (1 - weight) + target[index] * weight),
  );
  return `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/** Solid fill for coverage segments and active filter chips. */
export function perspectiveSegmentFill(accentColor: string): string {
  return mixHexRgb(accentColor, SEGMENT_FILL_MIX_TARGET, SEGMENT_FILL_MIX_WEIGHT);
}

/** Background + label color for perspective segments. */
export function perspectiveSegmentStyle(accentColor: string): {
  backgroundColor: string;
  color: string;
} {
  return {
    backgroundColor: perspectiveSegmentFill(accentColor),
    color: "#ffffff",
  };
}

/** Map legacy −1..+1 bias to Bangladesh political spectrum labels. */
export function biasScoreToPerspective(score: number | null): Perspective {
  if (score === null) return "neutral";
  if (score <= -0.35) return "opposition";
  if (score >= 0.35) return "establishment";
  return "neutral";
}
