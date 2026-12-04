import type { SectionType } from "@/api/types";

/**
 * Describes how each section's fields appear in the admin editor.
 * The editor renders these generically, so new section types need no new form code.
 * Keep in sync with the section content schemas in the API (see `LiveSection` in the contract).
 */
export type FieldDef =
  | { key: string; label: string; kind: "text"; placeholder?: string; hint?: string }
  | { key: string; label: string; kind: "textarea"; rows?: number }
  | { key: string; label: string; kind: "link"; hint?: string }
  | { key: string; label: string; kind: "image" }
  | { key: string; label: string; kind: "select"; options: { value: string; label: string }[] }
  | { key: string; label: string; kind: "faq" }
  | { key: string; label: string; kind: "gallery" }
  | { key: string; label: string; kind: "products" };

const LINK_HINT = "A page like /beans/guji, a section like #business, or a full https:// link";

export const SECTION_FIELDS: Record<SectionType, FieldDef[]> = {
  hero: [
    { key: "image", label: "Hero image", kind: "image" },
    { key: "eyebrow", label: "Small line above", kind: "text" },
    { key: "title", label: "Headline", kind: "text" },
    { key: "subtitle", label: "Text", kind: "text" },
    { key: "primaryLabel", label: "Main button label", kind: "text" },
    { key: "primaryHref", label: "Main button link", kind: "link", hint: LINK_HINT },
    { key: "secondaryLabel", label: "Second button label", kind: "text" },
    { key: "secondaryHref", label: "Second button link", kind: "link", hint: LINK_HINT },
  ],
  product_tiles: [
    { key: "title", label: "Title (for screen readers)", kind: "text" },
    { key: "productSlugs", label: "Coffees to show", kind: "products" },
  ],
  roast_compare: [{ key: "title", label: "Headline", kind: "text" }],
  banner: [
    { key: "image", label: "Image (optional)", kind: "image" },
    { key: "eyebrow", label: "Small line above", kind: "text" },
    { key: "title", label: "Headline", kind: "text" },
    { key: "text", label: "Text", kind: "textarea", rows: 2 },
    { key: "buttonLabel", label: "Button label", kind: "text" },
    { key: "buttonHref", label: "Button link", kind: "link", hint: LINK_HINT },
    {
      key: "tone",
      label: "Style",
      kind: "select",
      options: [
        { value: "dark", label: "Dark" },
        { value: "light", label: "Light" },
        { value: "accent", label: "Orange" },
        { value: "gold", label: "Gold (Reserve)" },
      ],
    },
  ],
  text_image: [
    { key: "image", label: "Image", kind: "image" },
    { key: "eyebrow", label: "Small line above", kind: "text" },
    { key: "title", label: "Headline", kind: "text" },
    { key: "body", label: "Text", kind: "textarea", rows: 5 },
    {
      key: "imageSide",
      label: "Image position",
      kind: "select",
      options: [
        { value: "left", label: "Left" },
        { value: "right", label: "Right" },
      ],
    },
  ],
  gallery: [
    { key: "title", label: "Title", kind: "text" },
    { key: "images", label: "Photos", kind: "gallery" },
  ],
  business: [
    { key: "eyebrow", label: "Small line above", kind: "text" },
    { key: "title", label: "Headline", kind: "text" },
    { key: "text", label: "Text", kind: "textarea", rows: 2 },
  ],
  telegram: [
    { key: "image", label: "Phone screen image (optional)", kind: "image" },
    { key: "eyebrow", label: "Small line above", kind: "text" },
    { key: "title", label: "Headline", kind: "text" },
    { key: "text", label: "Text", kind: "text" },
    { key: "buttonLabel", label: "Link label", kind: "text" },
  ],
  faq: [
    { key: "title", label: "Title", kind: "text" },
    { key: "items", label: "Questions", kind: "faq" },
  ],
  visit: [{ key: "title", label: "Headline", kind: "text" }],
};
