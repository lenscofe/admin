import type { SectionType } from "@/api/types";

/**
 * Which shared design controls each section type honours on the website (see web/src/lib/design.ts
 * and the section components). The editor only shows controls that change something.
 */
export interface DesignSupport {
  background: boolean;
  spacing: boolean;
  align: boolean;
  headingSize: boolean;
  animation: boolean;
}

const ALL: DesignSupport = { background: true, spacing: true, align: true, headingSize: true, animation: true };

export const DESIGN_SUPPORT: Record<SectionType, DesignSupport> = {
  hero: { ...ALL, animation: false },
  product_tiles: { background: false, spacing: false, align: false, headingSize: true, animation: false },
  roast_compare: { ...ALL, align: false },
  banner: { ...ALL, align: false },
  text_image: { ...ALL, align: false },
  gallery: ALL,
  business: { background: false, spacing: true, align: false, headingSize: true, animation: false },
  telegram: { ...ALL, align: false, animation: false },
  faq: ALL,
  visit: { ...ALL, align: false },
  features: ALL,
  testimonials: ALL,
  stats: ALL,
  // The 3D scene paints its own sky, spacing and motion; only the headline size applies.
  origin_3d: { background: false, spacing: false, align: false, headingSize: true, animation: false },
};

/**
 * Image placement controls per section type, or null when the section has no `imageStyle`.
 * `shape`/`corners` are left out where the frame is fixed (the Telegram phone).
 */
export const IMAGE_SUPPORT: Partial<Record<SectionType, { shape: boolean; size: boolean }>> = {
  hero: { shape: true, size: true },
  banner: { shape: true, size: true },
  text_image: { shape: true, size: true },
  telegram: { shape: false, size: true },
};

export interface SectionDesignValue {
  background: "auto" | "black" | "charcoal" | "light" | "white" | "orange" | "gold" | "image";
  backgroundImage: string | null;
  overlay: number;
  spacing: "auto" | "none" | "small" | "medium" | "large" | "xlarge";
  align: "auto" | "left" | "center";
  headingSize: "auto" | "small" | "large" | "xlarge";
  animation: "auto" | "fade" | "zoom" | "none";
  anchor: string;
  hideOn: "none" | "mobile" | "desktop";
}

export const DEFAULT_DESIGN: SectionDesignValue = {
  background: "auto",
  backgroundImage: null,
  overlay: 55,
  spacing: "auto",
  align: "auto",
  headingSize: "auto",
  animation: "auto",
  anchor: "",
  hideOn: "none",
};

export interface ImageStyleValue {
  focusX: number;
  focusY: number;
  fit: "cover" | "contain";
  size: "small" | "medium" | "large" | "xlarge";
  shape: "auto" | "square" | "portrait" | "tall" | "landscape" | "wide" | "circle";
  corners: "auto" | "none" | "small" | "large";
  overlay: number;
}

export const DEFAULT_IMAGE_STYLE: ImageStyleValue = {
  focusX: 50,
  focusY: 50,
  fit: "cover",
  size: "medium",
  shape: "auto",
  corners: "auto",
  overlay: 45,
};

/** Reads a design object from section content, filling anything missing with the defaults. */
export function readDesign(value: unknown): SectionDesignValue {
  return { ...DEFAULT_DESIGN, ...(value && typeof value === "object" ? (value as Partial<SectionDesignValue>) : {}) };
}

export function readImageStyle(value: unknown): ImageStyleValue {
  return {
    ...DEFAULT_IMAGE_STYLE,
    ...(value && typeof value === "object" ? (value as Partial<ImageStyleValue>) : {}),
  };
}

/** Number of design controls that differ from the defaults (shown on the collapsed panel). */
export function designChanges(d: SectionDesignValue): number {
  return (Object.keys(DEFAULT_DESIGN) as (keyof SectionDesignValue)[]).filter(
    (k) => k !== "backgroundImage" && k !== "overlay" && d[k] !== DEFAULT_DESIGN[k],
  ).length;
}
