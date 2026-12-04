import type { OrderFilter } from "./types";

/** React Query keys. Mutations invalidate by prefix, e.g. ["orders"] refreshes every filter. */
export const queryKeys = {
  me: ["me"] as const,
  dashboard: ["dashboard"] as const,
  orders: (filter?: OrderFilter) => (filter ? (["orders", filter] as const) : (["orders"] as const)),
  order: (id: string) => ["order", id] as const,
  products: ["products"] as const,
  product: (id: string) => ["product", id] as const,
  /** Sections of one page ("home" or a custom page slug). Without a page: every page, for invalidation. */
  sections: (page?: string) => (page ? (["sections", page] as const) : (["sections"] as const)),
  section: (id: string) => ["section", id] as const,
  sectionTypes: ["section-types"] as const,
  pages: ["pages"] as const,
  settings: ["settings"] as const,
  bulkRequests: ["bulk-requests"] as const,
};

/** New orders show up without a reload. */
export const LIVE_REFRESH_MS = 20_000;
