/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { missingItemFields, SECTION_FIELDS } from "./section-fields.ts";

test("missingItemFields flags empty required item fields with the API's keys", () => {
  const content = {
    title: "",
    items: [
      { quote: "Best coffee in town.", name: "Hana", role: "" },
      { quote: "  ", name: "", role: "Addis Ababa" },
    ],
  };
  assert.deepEqual(missingItemFields(SECTION_FIELDS.testimonials, content), {
    "items.1.quote": "Required",
    "items.1.name": "Required",
  });
});

test("missingItemFields ignores optional fields and sections without items", () => {
  assert.deepEqual(missingItemFields(SECTION_FIELDS.features, { items: [{ title: "Fresh", text: "" }] }), {});
  assert.deepEqual(missingItemFields(SECTION_FIELDS.stats, { title: "Numbers" }), {});
  assert.deepEqual(missingItemFields(SECTION_FIELDS.hero, { title: "" }), {});
});
