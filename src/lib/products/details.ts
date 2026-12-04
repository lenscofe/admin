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
}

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
