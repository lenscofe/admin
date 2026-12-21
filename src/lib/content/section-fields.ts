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
  | {
      key: string;
      label: string;
      kind: "select";
      options: { value: string; label: string }[];
      /** Added with the design controls: hidden while the API is older and would drop it on save. */
      newer?: true;
    }
  | { key: string; label: string; kind: "faq" }
  | { key: string; label: string; kind: "gallery" }
  | { key: string; label: string; kind: "products" }
  /** One coffee from the shop; empty = the first coffee. */
  | { key: string; label: string; kind: "product" }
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

const LINK_HINT = "A page like /business or /beans/guji, a section's link name like #offer, or a full https:// link";

/** A story chapter's switch. */
const CHAPTER = [
  { value: "on", label: "Shown" },
  { value: "off", label: "Hidden (skipped, the page gets shorter)" },
];

export const SECTION_FIELDS: Record<SectionType, FieldDef[]> = {
  hero: [
    { key: "image", label: "Hero image", kind: "image" },
    {
      key: "layout",
      label: "Layout",
      kind: "select",
      newer: true,
      options: [
        { value: "centered", label: "Centred: text above a framed photo" },
        { value: "split", label: "Side by side: text left, photo right" },
        { value: "cover", label: "Full-screen photo with text on top" },
      ],
    },
    { key: "eyebrow", label: "Small line above", kind: "text" },
    { key: "title", label: "Headline", kind: "text" },
    { key: "subtitle", label: "Text", kind: "text" },
    { key: "primaryLabel", label: "Main button label", kind: "text" },
    { key: "primaryHref", label: "Main button link", kind: "link", hint: LINK_HINT },
    { key: "secondaryLabel", label: "Second button label", kind: "text" },
    { key: "secondaryHref", label: "Second button link", kind: "link", hint: LINK_HINT },
  ],
  product_tiles: [
    {
      key: "layout",
      label: "Layout",
      kind: "select",
      newer: true,
      options: [
        { value: "carousel", label: "Row that scrolls sideways (shows the title)" },
        { value: "grid", label: "Grid of large tiles" },
      ],
    },
    { key: "title", label: "Title (shown above the row; screen readers only in the grid)", kind: "text" },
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
    {
      key: "imageSide",
      label: "Image position",
      kind: "select",
      newer: true,
      options: [
        { value: "right", label: "Right" },
        { value: "left", label: "Left" },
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
    {
      key: "layout",
      label: "Layout",
      kind: "select",
      newer: true,
      options: [
        { value: "grid", label: "Grid: even tiles" },
        { value: "mosaic", label: "Mosaic: first photo large" },
        { value: "strip", label: "Strip: one row that scrolls sideways" },
      ],
    },
    {
      key: "columns",
      label: "Photos per row on computers (grid and mosaic)",
      kind: "select",
      newer: true,
      options: [
        { value: "2", label: "2" },
        { value: "3", label: "3" },
        { value: "4", label: "4" },
      ],
    },
    {
      key: "shape",
      label: "Photo shape",
      kind: "select",
      newer: true,
      options: [
        { value: "square", label: "Square" },
        { value: "portrait", label: "Portrait" },
        { value: "landscape", label: "Landscape" },
        { value: "wide", label: "Wide" },
      ],
    },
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
  origin_3d: [
    // Which coffees, and in what order (the picking order).
    { key: "productSlugs", label: "Coffees in the story, in the order you pick them", kind: "products" },
    { key: "productSlug", label: "Coffee the ring starts on", kind: "product" },
    // 1. The ring (always shown: it is the way in).
    { key: "eyebrow", label: "Ring: small line above", kind: "text" },
    { key: "title", label: "Ring: headline", kind: "text" },
    { key: "text", label: "Ring: text (optional)", kind: "textarea", rows: 3 },
    // 2. The coffee steps out.
    { key: "chapterStep", label: "Chapter: the coffee steps out", kind: "select", options: CHAPTER },
    { key: "stageWords", label: "Step out: big words (the first word gets its own line)", kind: "text" },
    { key: "stageLine", label: "Step out: line under them", kind: "text" },
    { key: "buttonLabel", label: "Step out: button (opens the coffee's page)", kind: "text" },
    // 3–4. Facts on the back, and the storm of beans.
    { key: "chapterFacts", label: "Chapter: facts on the bag", kind: "select", options: CHAPTER },
    { key: "chapterStorm", label: 'Chapter: storm of beans and "Coffee Arabica"', kind: "select", options: CHAPTER },
    // 5. The coffee ceremony.
    { key: "chapterBrew", label: "Chapter: the coffee ceremony", kind: "select", options: CHAPTER },
    { key: "brewEyebrow", label: "Ceremony: small line above", kind: "text" },
    { key: "brewWord1", label: "Ceremony: first word (beans ground)", kind: "text" },
    { key: "brewLine1", label: "Ceremony: first line", kind: "textarea", rows: 2 },
    { key: "brewWord2", label: "Ceremony: second word (brewed in the jebena)", kind: "text" },
    { key: "brewLine2", label: "Ceremony: second line", kind: "textarea", rows: 2 },
    { key: "brewWord3", label: "Ceremony: third word (poured into the cini)", kind: "text" },
    { key: "brewLine3", label: "Ceremony: third line", kind: "textarea", rows: 2 },
    // 6. The lineup.
    { key: "chapterLineup", label: "Chapter: lineup of every coffee", kind: "select", options: CHAPTER },
    {
      key: "lineupTitle",
      label: "Lineup: heading",
      kind: "text",
      placeholder: 'Empty: "Four coffees. One roastery." (counts itself)',
    },
    // 7. The origin story, after the 3D.
    { key: "chapterOrigin", label: "After the story: where the coffee comes from", kind: "select", options: CHAPTER },
    { key: "originEyebrow", label: "Origin: small line above", kind: "text" },
    { key: "originTitle", label: "Origin: headline", kind: "text" },
    { key: "originText", label: "Origin: text (an empty line starts a new paragraph)", kind: "textarea", rows: 7 },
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
