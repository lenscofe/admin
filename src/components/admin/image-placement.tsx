import { DEFAULT_IMAGE_STYLE, type ImageStyleValue } from "@/lib/content/design";
import { FocalPoint } from "./focal-point";
import { Segmented } from "./segmented";

/**
 * "Image placement" card: focus point, fit, size, shape and corners of a section's main photo.
 * Shown only once a photo is uploaded. `cover` = the photo fills the whole section (hero only).
 */
export function ImagePlacement({
  previewUrl,
  value,
  onChange,
  options,
}: {
  previewUrl: string;
  value: ImageStyleValue;
  onChange: (next: ImageStyleValue) => void;
  options: { shape: boolean; size: boolean; cover?: boolean };
}) {
  const set = <K extends keyof ImageStyleValue>(k: K, v: ImageStyleValue[K]) => onChange({ ...value, [k]: v });
  const changed = JSON.stringify(value) !== JSON.stringify(DEFAULT_IMAGE_STYLE);

  return (
    <div className="flex flex-col gap-5 rounded-[18px] bg-white p-4">
      <div>
        <p className="text-[16px] font-semibold">Image placement</p>
        <p className="text-[13px] text-fog">Tap the part of the photo that must always stay in view.</p>
      </div>
      <FocalPoint
        src={previewUrl}
        x={value.focusX}
        y={value.focusY}
        onChange={(x, y) => onChange({ ...value, focusX: x, focusY: y })}
      />

      {options.cover ? (
        <label className="flex flex-col gap-1.5 text-[13px] text-fog">
          <span>
            Darken the photo so text stays readable: <strong className="text-graphite">{value.overlay}%</strong>
          </span>
          <input
            type="range"
            min={0}
            max={90}
            step={5}
            value={value.overlay}
            onChange={(e) => set("overlay", Number(e.target.value))}
            className="accent-graphite"
          />
        </label>
      ) : (
        <>
          <Segmented
            label="Fit"
            value={value.fit}
            onChange={(v) => set("fit", v)}
            hint={value.fit === "contain" ? "The whole photo shows; empty space may appear around it." : undefined}
            options={[
              { value: "cover", label: "Fill the frame" },
              { value: "contain", label: "Show whole photo" },
            ]}
          />
          {options.size && (
            <Segmented
              label="Size"
              value={value.size}
              onChange={(v) => set("size", v)}
              options={[
                { value: "small", label: "Small" },
                { value: "medium", label: "Medium" },
                { value: "large", label: "Large" },
                { value: "xlarge", label: "Extra large" },
              ]}
            />
          )}
          {options.shape && (
            <>
              <Segmented
                label="Shape"
                value={value.shape}
                onChange={(v) => set("shape", v)}
                options={[
                  { value: "auto", label: "Auto" },
                  { value: "square", label: "Square" },
                  { value: "portrait", label: "Portrait" },
                  { value: "tall", label: "Tall" },
                  { value: "landscape", label: "Landscape" },
                  { value: "wide", label: "Wide" },
                  { value: "circle", label: "Circle" },
                ]}
              />
              {value.shape !== "circle" && (
                <Segmented
                  label="Corners"
                  value={value.corners}
                  onChange={(v) => set("corners", v)}
                  options={[
                    { value: "auto", label: "Auto" },
                    { value: "none", label: "Square" },
                    { value: "small", label: "Soft" },
                    { value: "large", label: "Round" },
                  ]}
                />
              )}
            </>
          )}
        </>
      )}

      {changed && (
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_IMAGE_STYLE })}
          className="min-h-10 self-start text-sm font-medium text-accent-strong"
        >
          Reset image placement
        </button>
      )}
    </div>
  );
}
