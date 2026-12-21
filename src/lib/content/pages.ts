import type { AdminPage } from "@/api/types";
import { slugify } from "../utils.ts";

/**
 * Custom website pages (e.g. /story) built from sections like the homepage. The homepage is
 * the built-in page "home": it has no settings and is not in the pages list.
 */
export const HOME_PAGE = "home";

/** Keep in sync with RESERVED_PAGE_SLUGS in the API. The API has the final say. */
const RESERVED = new Set([
  HOME_PAGE,
  "admin",
  "api",
  "app",
  "bag",
  "beans",
  "cart",
  "checkout",
  "icon",
  "login",
  "order",
  "orders",
  "preview",
  "robots",
  "sitemap",
  "static",
  "tg",
  "v1",
  "_next",
]);

const SLUG_MAX = 40;

/** The Website screen for a page. The homepage has the plain URL. */
export function websitePath(page: string): string {
  return page === HOME_PAGE ? "/website" : `/website?page=${encodeURIComponent(page)}`;
}

/** The section editor, remembering which page the section belongs to (for the back link). */
export function sectionPath(id: string, page: string): string {
  return page === HOME_PAGE ? `/website/${id}` : `/website/${id}?page=${encodeURIComponent(page)}`;
}

/** "Our Story!" → "our-story", cut to the API's 40-character limit. */
export function pageSlugFromTitle(title: string): string {
  return slugify(title).slice(0, SLUG_MAX).replace(/-+$/, "");
}

/** Why the API would refuse this page address, or null when it looks fine. */
export function pageSlugProblem(slug: string): string | null {
  if (slug.length < 2) return "Use at least 2 characters";
  if (slug.length > SLUG_MAX) return `Use at most ${SLUG_MAX} characters`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return "Use lowercase letters, numbers and dashes only";
  if (RESERVED.has(slug)) return "This address is used by the website. Pick another.";
  return null;
}

export type PageStatus = "draft" | "live" | "hidden";

export function pageStatus(page: Pick<AdminPage, "publishedAt" | "visible">): PageStatus {
  if (!page.publishedAt) return "draft";
  return page.visible ? "live" : "hidden";
}

export const PAGE_STATUS_LABEL: Record<PageStatus, string> = {
  draft: "Not published yet",
  live: "Live",
  hidden: "Hidden",
};
