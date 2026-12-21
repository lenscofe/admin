/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { detailsErrors, EMPTY_DETAILS, toDetailsForm, toDetailsInput } from "./details.ts";

test("products without details get an empty details form", () => {
  assert.deepEqual(toDetailsForm(undefined), EMPTY_DETAILS);
  assert.deepEqual(toDetailsForm(null), EMPTY_DETAILS);
  assert.deepEqual(toDetailsForm({ producer: "Hambela" }), { ...EMPTY_DETAILS, producer: "Hambela" });
});

test("an empty form saves as empty details", () => {
  assert.deepEqual(toDetailsInput(EMPTY_DETAILS), {
    storyTitle: "",
    producer: "",
    harvest: "",
    acidity: 0,
    body: 0,
    sweetness: 0,
    brewMethods: [],
    brewGuide: [],
    gallery: [],
    bag: EMPTY_DETAILS.bag,
  });
});

test("bag words are kept, trimmed, and empty for coffees saved before them", () => {
  assert.deepEqual(toDetailsForm({ producer: "Hambela" }).bag, EMPTY_DETAILS.bag);
  const form = toDetailsForm({ bag: { ...EMPTY_DETAILS.bag, line1: "Single origin" } });
  assert.equal(form.bag.line1, "Single origin");
  assert.equal(toDetailsInput({ ...form, bag: { ...form.bag, name: " Reserve " } }).bag.name, "Reserve");
});

test("details round-trip, trimmed, with brew methods split on commas", () => {
  const form = toDetailsForm({
    storyTitle: "From Guji",
    producer: "Hambela",
    harvest: "Nov–Jan",
    acidity: 4,
    body: 2,
    sweetness: 3,
    brewMethods: ["Pour-over", "French press"],
    brewGuide: [{ value: "18 g", label: "Coffee" }],
    gallery: [{ image: "products/a.jpg", alt: "Drying beds" }],
  });
  assert.equal(form.brewMethods, "Pour-over, French press");
  const input = toDetailsInput({
    ...form,
    storyTitle: "  From Guji ",
    brewMethods: " Pour-over, ,French press, ",
    brewGuide: [...form.brewGuide, { value: " 300 ml ", label: "" }],
  });
  assert.equal(input.storyTitle, "From Guji");
  assert.deepEqual(input.brewMethods, ["Pour-over", "French press"]);
  // Half-filled rows are kept so API errors point at the right row.
  assert.deepEqual(input.brewGuide, [
    { value: "18 g", label: "Coffee" },
    { value: "300 ml", label: "" },
  ]);
  assert.deepEqual(input.gallery, [{ image: "products/a.jpg", alt: "Drying beds" }]);
  assert.equal(input.acidity, 4);
});

test("detailsErrors asks for both parts of each brew step", () => {
  assert.deepEqual(detailsErrors(EMPTY_DETAILS), {});
  assert.deepEqual(
    detailsErrors({
      ...EMPTY_DETAILS,
      brewGuide: [
        { value: "18 g", label: "Coffee" },
        { value: " ", label: "Water" },
        { value: "", label: "" },
      ],
    }),
    {
      "details.brewGuide.1.value": "Required",
      "details.brewGuide.2.value": "Required",
      "details.brewGuide.2.label": "Required",
    },
  );
});
