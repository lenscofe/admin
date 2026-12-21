import type { ProductDetails } from "@/api/types";

/**
 * The "Story & details" part of the product form. Brew methods are typed comma-separated
 * (like tasting notes); everything else maps one to one to the API's ProductDetails.
 */
export interface DetailsForm {
  storyTitle: string;
  producer: string;
  harvest: string;
  acidity: number;
  body: number;
  sweetness: number;
  /** Comma-separated in the form; an array in the API. */
  brewMethods: string;
  brewGuide: { value: string; label: string }[];
  gallery: { image: string; alt: string }[];
  /** The words printed on the bag; empty = the standard ones, "-" = leave the line off. */
  bag: ProductDetails["bag"];
}

export type BagWord = keyof ProductDetails["bag"];

/** The bag's words in the order they are printed, with what stands there while the field is empty. */
export const BAG_WORDS: {
  title: string;
  words: { key: BagWord; label: string; max: number; standard: (c: { name: string; roast: string }) => string }[];
}[] = [
  {
    title: "Front",
    words: [
      { key: "underLogo", label: "Under the LENS logo", max: 20, standard: () => "Coffee" },
      { key: "name", label: "Name on the bag", max: 40, standard: (c) => c.name || "The coffee's name" },
      { key: "line1", label: "First small line", max: 50, standard: () => "100% Arabica coffee" },
      {
        key: "line2",
        label: "Second small line",
        max: 50,
        standard: (c) => `${c.roast.charAt(0).toUpperCase()}${c.roast.slice(1)} roast · Ethiopian coffee`,
      },
      { key: "origin", label: "Product of (front and back)", max: 30, standard: () => "Ethiopia" },
    ],
  },
  {
    title: "Back",
    words: [
      { key: "grown", label: "Mountain icon (only with an altitude)", max: 30, standard: () => "Highland grown" },
      { key: "arabica", label: "Bean icon", max: 30, standard: () => "100% Arabica" },
      { key: "roasted", label: "Flame icon", max: 30, standard: () => "Roasted in Addis" },
      {
        key: "brewTitle",
        label: "Over the brew methods (only when there are some)",
        max: 30,
        standard: () => "Brewing suggestion",
      },
      {
        key: "storage",
        label: "Storage line",
        max: 80,
        standard: () => "Keep in a cool, dry place. Seal tightly after opening.",
      },
      { key: "roastedOn", label: "Roast date box", max: 20, standard: () => "Roasted on" },
    ],
  },
];

export const MAX_BREW_STEPS = 6;
export const MAX_DETAIL_PHOTOS = 6;

/** 0 means "not set": the website leaves that scale out. */
export const FLAVOUR_SCALES = [
  { key: "acidity", label: "Acidity" },
  { key: "body", label: "Body" },
  { key: "sweetness", label: "Sweetness" },
] as const;

export const EMPTY_DETAILS: DetailsForm = {
  storyTitle: "",
  producer: "",
  harvest: "",
  acidity: 0,
  body: 0,
  sweetness: 0,
  brewMethods: "",
  brewGuide: [],
  gallery: [],
  bag: {
    underLogo: "",
    name: "",
    line1: "",
    line2: "",
    origin: "",
    grown: "",
    arabica: "",
    roasted: "",
    brewTitle: "",
    storage: "",
    roastedOn: "",
  },
};

/** Products saved before details existed may come back without some fields. */
export function toDetailsForm(details: Partial<ProductDetails> | null | undefined): DetailsForm {
  const d = details ?? {};
  return {
    storyTitle: d.storyTitle ?? "",
    producer: d.producer ?? "",
    harvest: d.harvest ?? "",
    acidity: d.acidity ?? 0,
    body: d.body ?? 0,
    sweetness: d.sweetness ?? 0,
    brewMethods: (d.brewMethods ?? []).join(", "),
    brewGuide: (d.brewGuide ?? []).map((s) => ({ value: s.value, label: s.label })),
    gallery: (d.gallery ?? []).map((g) => ({ image: g.image, alt: g.alt ?? "" })),
    bag: { ...EMPTY_DETAILS.bag, ...d.bag },
  };
}

/**
 * Form → API body. Brew guide rows are sent as typed, even empty ones, so the API's field
 * errors ("details.brewGuide.1.label") line up with the rows on screen.
 */
export function toDetailsInput(form: DetailsForm): ProductDetails {
  return {
    storyTitle: form.storyTitle.trim(),
    producer: form.producer.trim(),
    harvest: form.harvest.trim(),
    acidity: form.acidity,
    body: form.body,
    sweetness: form.sweetness,
    brewMethods: form.brewMethods
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    brewGuide: form.brewGuide.map((s) => ({ value: s.value.trim(), label: s.label.trim() })),
    gallery: form.gallery.map((g) => ({ image: g.image, alt: g.alt.trim() })),
    bag: Object.fromEntries(Object.entries(form.bag).map(([k, w]) => [k, w.trim()])) as ProductDetails["bag"],
  };
}

/** Brew guide rows need both parts. Keyed like the API's errors, so the same fields light up. */
export function detailsErrors(form: DetailsForm): Record<string, string> {
  const errors: Record<string, string> = {};
  form.brewGuide.forEach((step, i) => {
    if (!step.value.trim()) errors[`details.brewGuide.${i}.value`] = "Required";
    if (!step.label.trim()) errors[`details.brewGuide.${i}.label`] = "Required";
  });
  return errors;
}
