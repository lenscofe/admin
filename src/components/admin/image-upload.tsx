import { useRef, useState } from "react";
import { errorMessage } from "@/api/errors";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, uploadImage } from "@/api/upload";
import type { UploadFolder } from "@/api/types";

/**
 * Picks an image and uploads it straight to object storage (presigned POST from the API).
 * Reports the storage key (saved in content) and its public URL (for the preview).
 */
export function ImageUpload({
  folder,
  previewUrl,
  onUploaded,
  onRemove,
  label = "Image",
}: {
  folder: UploadFolder;
  previewUrl: string | null;
  onUploaded: (key: string, publicUrl: string) => void;
  onRemove?: () => void;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const { key, publicUrl } = await uploadImage(folder, file);
      onUploaded(key, publicUrl);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-[18px] bg-white p-3.5">
      <div
        className="size-16 shrink-0 rounded-xl bg-mist bg-cover bg-center"
        style={previewUrl ? { backgroundImage: `url("${previewUrl}")` } : undefined}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{label}</p>
        <p className="truncate text-[13px] text-fog">
          {busy
            ? "Uploading…"
            : previewUrl
              ? "Uploaded"
              : `JPG, PNG or WebP, up to ${MAX_IMAGE_BYTES / 1024 / 1024} MB`}
        </p>
        {error && (
          <p role="alert" className="text-[13px] text-red-600">
            {error}
          </p>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        className="hidden"
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      <div className="flex items-center gap-1">
        {previewUrl && onRemove && (
          <button type="button" onClick={onRemove} disabled={busy} className="min-h-10 px-2 text-sm text-red-700">
            Remove
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="min-h-10 rounded-full bg-graphite px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Uploading…" : previewUrl ? "Change" : "Upload"}
        </button>
      </div>
    </div>
  );
}
