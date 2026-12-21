/**
 * A draft as the website expects it: pictures as public URLs instead of storage keys (the API does
 * the same to published content; see `withMediaUrls` in the backend). A key without a known URL
 * becomes null: no picture, rather than a broken one.
 */
export function withPreviewUrls(
  content: Record<string, unknown>,
  previews: Record<string, string>,
): Record<string, unknown> {
  const url = (key: unknown) => (typeof key === "string" ? (previews[key] ?? null) : null);
  const out = { ...content };
  if ("image" in out) out.image = url(out.image);
  if (Array.isArray(out.images))
    out.images = (out.images as { image: string }[]).map((i) => ({ ...i, image: url(i.image) ?? "" }));
  const design = out.design as { backgroundImage?: unknown } | undefined;
  if (design) out.design = { ...design, backgroundImage: url(design.backgroundImage) };
  return out;
}
