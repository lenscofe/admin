/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { pageSlugFromTitle, pageSlugProblem, pageStatus, sectionPath, websitePath } from "./pages.ts";

test("websitePath and sectionPath keep the page in the URL, except for the homepage", () => {
  assert.equal(websitePath("home"), "/website");
  assert.equal(websitePath("story"), "/website?page=story");
  assert.equal(sectionPath("abc", "home"), "/website/abc");
  assert.equal(sectionPath("abc", "wholesale-info"), "/website/abc?page=wholesale-info");
});

test("pageSlugFromTitle makes a valid address from a title", () => {
  assert.equal(pageSlugFromTitle("Our Story!"), "our-story");
  assert.equal(pageSlugFromTitle("  Wholesale & Cafés  "), "wholesale-cafes");
  const long = pageSlugFromTitle("a ".repeat(30) + "b".repeat(30));
  assert.ok(long.length <= 40);
  assert.ok(!long.endsWith("-"));
});

test("pageSlugProblem mirrors the API's rules", () => {
  assert.equal(pageSlugProblem("story"), null);
  assert.equal(pageSlugProblem("our-story-2"), null);
  assert.match(pageSlugProblem("a") ?? "", /at least 2/);
  assert.match(pageSlugProblem("x".repeat(41)) ?? "", /at most 40/);
  assert.match(pageSlugProblem("Our Story") ?? "", /lowercase/);
  assert.match(pageSlugProblem("our--story") ?? "", /lowercase/);
  assert.match(pageSlugProblem("-story") ?? "", /lowercase/);
  assert.match(pageSlugProblem("beans") ?? "", /used by the website/);
  assert.match(pageSlugProblem("home") ?? "", /used by the website/);
});

test("pageStatus: never published, live, or hidden", () => {
  assert.equal(pageStatus({ publishedAt: null, visible: true }), "draft");
  assert.equal(pageStatus({ publishedAt: null, visible: false }), "draft");
  assert.equal(pageStatus({ publishedAt: "2026-12-04T10:00:00Z", visible: true }), "live");
  assert.equal(pageStatus({ publishedAt: "2026-12-04T10:00:00Z", visible: false }), "hidden");
});
