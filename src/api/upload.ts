import { api, unwrap } from "./client";
import { ApiError } from "./errors";
import type { UploadFolder } from "./types";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/**
 * Uploads an image straight from the browser to object storage with a presigned POST.
 * The API picks the storage key and its POST policy enforces type and size; the checks here
 * only give staff a quicker, clearer message.
 */
export async function uploadImage(folder: UploadFolder, file: File): Promise<{ key: string; publicUrl: string }> {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ApiError(422, "validation_failed", "Use a JPG, PNG, WebP or AVIF image.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ApiError(422, "validation_failed", `Images must be under ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`);
  }

  const ticket = await unwrap(
    api.POST("/v1/admin/uploads", { body: { folder, contentType: file.type, size: file.size } }),
  );

  const form = new FormData();
  for (const [name, value] of Object.entries(ticket.fields)) form.append(name, value);
  form.append("file", file); // must be the last field of a presigned POST

  let res: Response;
  try {
    res = await fetch(ticket.url, { method: "POST", body: form });
  } catch {
    throw new ApiError(0, "network", "Upload failed. Check your connection and try again.");
  }
  if (!res.ok) throw new ApiError(res.status, "upload_failed", "Upload failed. Try a smaller image or try again.");
  return { key: ticket.key, publicUrl: ticket.publicUrl };
}
