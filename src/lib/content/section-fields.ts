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
  | { key: string; label: string; kind: "products" }
  | {
      key: string;
      label: string;
      kind: "items";
      /** Heading of each item card, numbered: "Point 1". */
      itemLabel: string;
      /** Text of the add button: "+ Add point". */
      addLabel: string;
      max: number;
      fields: ItemFieldDef[];
    };

/** One field inside a repeated item (features, testimonials, numbers). */
export interface ItemFieldDef {
  key: string;
  label: string;
  kind: "text" | "textarea";
  maxLength: number;
  placeholder?: string;
  /** Checked before saving, so staff see "Required" instead of the API's generic message. */
  required?: boolean;
}

/** Field errors for empty required item fields, keyed like the API's: "items.0.title". */
export function missingItemFields(fields: FieldDef[], content: Record<string, unknown>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    if (f.kind !== "items" || !Array.isArray(content[f.key])) continue;
    (content[f.key] as Record<string, unknown>[]).forEach((item, i) => {
      for (const field of f.fields) {
        const value = item[field.key];
        if (field.required && (typeof value !== "string" || !value.trim())) {
          errors[`${f.key}.${i}.${field.key}`] = "Required";
        }
      }
    });
  }
  return errors;
}

const LINK_HINT = "A page like /story or /beans/guji, a section like #business, or a full https:// link";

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
  features: [
    { key: "eyebrow", label: "Small line above", kind: "text" },
    { key: "title", label: "Headline", kind: "text" },
    {
      key: "items",
      label: "Points",
      kind: "items",
      itemLabel: "Point",
      addLabel: "+ Add point",
      max: 6,
      fields: [
        {
          key: "title",
          label: "Title",
          kind: "text",
          maxLength: 60,
          required: true,
          placeholder: "Roasted every week",
        },
        { key: "text", label: "Text", kind: "textarea", maxLength: 240 },
      ],
    },
  ],
  testimonials: [
    { key: "title", label: "Headline", kind: "text" },
    {
      key: "items",
      label: "Quotes",
      kind: "items",
      itemLabel: "Quote",
      addLabel: "+ Add quote",
      max: 9,
      fields: [
        { key: "quote", label: "Quote", kind: "textarea", maxLength: 400, required: true },
        { key: "name", label: "Name", kind: "text", maxLength: 60, required: true },
        { key: "role", label: "Role or city (optional)", kind: "text", maxLength: 60, placeholder: "Addis Ababa" },
      ],
    },
  ],
  stats: [
    { key: "title", label: "Headline", kind: "text" },
    {
      key: "items",
      label: "Numbers",
      kind: "items",
      itemLabel: "Number",
      addLabel: "+ Add number",
      max: 4,
      fields: [
        { key: "value", label: "Number", kind: "text", maxLength: 20, required: true, placeholder: "2,300 m" },
        { key: "label", label: "Label", kind: "text", maxLength: 60, required: true, placeholder: "Altitude" },
      ],
    },
  ],
};
