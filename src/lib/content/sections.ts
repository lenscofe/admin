import type { SectionType } from "@/api/types";

/**
 * Labels for section types. The API's /v1/admin/section-types is authoritative (used for the
 * "Add a section" sheet); this copy lets lists and headings render without waiting for it.
 */
export const SECTION_META: Record<SectionType, { label: string; description: string }> = {
  hero: { label: "Hero", description: "Big headline, image and buttons" },
  product_tiles: { label: "Product tiles", description: "Grid of coffees" },
  roast_compare: { label: "Roast compare", description: "Light, medium, dark explainer" },
  banner: { label: "Banner", description: "Promotion or announcement" },
  text_image: { label: "Text + image", description: "Story or feature" },
  gallery: { label: "Gallery", description: "Up to 9 photos" },
  business: { label: "Business", description: "Bulk-order request form" },
  telegram: { label: "Telegram", description: "Promote the Mini App" },
  faq: { label: "FAQ", description: "Questions and answers" },
  visit: { label: "Visit", description: "Address, hours and contact" },
  features: { label: "Features", description: "Three to six short selling points" },
  testimonials: { label: "Testimonials", description: "Customer quotes" },
  stats: { label: "Numbers", description: "Up to four big numbers, e.g. 2,300 m altitude" },
  origin_3d: {
    label: "3D coffee story",
    description: "Every coffee's 3D bag, from a turning ring to a poured cup, as people scroll",
  },
};

export function sectionLabel(type: SectionType): string {
  return SECTION_META[type]?.label ?? type;
}
