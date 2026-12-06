import { useState } from "react";
import type { SectionType } from "@/api/types";
import { Field, Input } from "@/components/ui/field";
import { DEFAULT_DESIGN, DESIGN_SUPPORT, designChanges, type SectionDesignValue } from "@/lib/content/design";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./image-upload";
import { Segmented } from "./segmented";

const BACKGROUNDS: { value: SectionDesignValue["background"]; label: string; swatch: string }[] = [
  { value: "auto", label: "Auto", swatch: "bg-[linear-gradient(135deg,#fff_0_50%,#000_50%_100%)]" },
  { value: "black", label: "Black", swatch: "bg-black" },
  { value: "charcoal", label: "Charcoal", swatch: "bg-[#1d1d1f]" },
  { value: "gold", label: "Gold", swatch: "bg-[radial-gradient(circle_at_70%_50%,#6b5232,#070707_75%)]" },
  { value: "light", label: "Light", swatch: "bg-[#f5f5f7]" },
  { value: "white", label: "White", swatch: "bg-white" },
  { value: "orange", label: "Orange", swatch: "bg-accent" },
  { value: "image", label: "Photo", swatch: "bg-[linear-gradient(135deg,#3f5a3a,#a77b4f)]" },
];

/**
 * The collapsible "Design" card in the section editor: background, spacing, alignment, heading
 * size, animation, anchor and where the section shows. "Auto" keeps the section's built-in look.
 */
export function DesignPanel({
  type,
  value,
  onChange,
  previews,
  onPreview,
  errors,
  hideBackground = false,
}: {
  type: SectionType;
  value: SectionDesignValue;
  onChange: (next: SectionDesignValue) => void;
  previews: Record<string, string>;
  onPreview: (key: string, url: string) => void;
  errors: Record<string, string>;
  /** The full-screen photo hero covers the background, so the choice would do nothing. */
  hideBackground?: boolean;
}) {
  const support = DESIGN_SUPPORT[type];
  const set = <K extends keyof SectionDesignValue>(k: K, v: SectionDesignValue[K]) => onChange({ ...value, [k]: v });
  const changes = designChanges(value);
  // Starts open when something is changed, then stays as staff leave it (doesn't snap shut at 0).
  const [open, setOpen] = useState(changes > 0);
  // An error inside the panel (e.g. a link name already in use) must be visible: open the panel
  // when one appears (React's "adjust state when a value changes" pattern, no effect needed).
  const hasError = Object.keys(errors).some((k) => k.startsWith("design."));
  const [hadError, setHadError] = useState(hasError);
  if (hasError !== hadError) {
    setHadError(hasError);
    if (hasError) setOpen(true);
  }

  return (
    <details className="group rounded-[18px] bg-white" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4">
        <span>
          <span className="text-[16px] font-semibold">Design</span>
          <span className="ml-2 text-[13px] text-fog">
            {changes === 0 ? "Built-in look" : `${changes} change${changes === 1 ? "" : "s"}`}
          </span>
        </span>
        <span aria-hidden className="text-xl text-fog transition-transform group-open:rotate-90">
          ›
        </span>
      </summary>

      <div className="flex flex-col gap-5 border-t border-mist px-4 pt-4 pb-5">
        {support.background && !hideBackground && (
          <div className="flex flex-col gap-2">
            <span className="text-[13px] text-fog">Background</span>
            <div role="radiogroup" aria-label="Background" className="flex flex-wrap gap-2">
              {BACKGROUNDS.map((b) => {
                const on = value.background === b.value;
                return (
                  <button
                    key={b.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set("background", b.value)}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm",
                      on ? "border-graphite bg-graphite font-semibold text-white" : "border-silver",
                    )}
                  >
                    <span aria-hidden className={cn("size-7 rounded-full border border-black/10", b.swatch)} />
                    {b.label}
                  </button>
                );
              })}
            </div>
            {value.background === "image" && (
              <div className="flex flex-col gap-3 rounded-2xl bg-mist p-2">
                <ImageUpload
                  folder="site"
                  label="Background photo"
                  previewUrl={value.backgroundImage ? (previews[value.backgroundImage] ?? null) : null}
                  onUploaded={(key, url) => {
                    onPreview(key, url);
                    set("backgroundImage", key);
                  }}
                  onRemove={() => set("backgroundImage", null)}
                />
                <label className="flex flex-col gap-1.5 px-2 pb-1 text-[13px] text-fog">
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
                {!value.backgroundImage && (
                  <p className="px-2 pb-1 text-[13px] text-fog">Upload a photo. Until then the section is black.</p>
                )}
              </div>
            )}
          </div>
        )}

        {support.spacing && (
          <Segmented
            label="Space above and below"
            value={value.spacing}
            onChange={(v) => set("spacing", v)}
            options={[
              { value: "auto", label: "Auto" },
              { value: "none", label: "None" },
              { value: "small", label: "S" },
              { value: "medium", label: "M" },
              { value: "large", label: "L" },
              { value: "xlarge", label: "XL" },
            ]}
          />
        )}

        {support.align && (
          <Segmented
            label="Text alignment"
            value={value.align}
            onChange={(v) => set("align", v)}
            options={[
              { value: "auto", label: "Auto" },
              { value: "left", label: "Left" },
              { value: "center", label: "Centre" },
            ]}
          />
        )}

        {support.headingSize && (
          <Segmented
            label="Headline size"
            value={value.headingSize}
            onChange={(v) => set("headingSize", v)}
            options={[
              { value: "small", label: "Smaller" },
              { value: "auto", label: "Normal" },
              { value: "large", label: "Bigger" },
              { value: "xlarge", label: "Huge" },
            ]}
          />
        )}

        {support.animation && (
          <Segmented
            label="Animation as it scrolls into view"
            value={value.animation}
            onChange={(v) => set("animation", v)}
            options={[
              { value: "auto", label: "Rise" },
              { value: "fade", label: "Fade" },
              { value: "zoom", label: "Zoom" },
              { value: "none", label: "None" },
            ]}
          />
        )}

        <Segmented
          label="Show on"
          value={value.hideOn}
          onChange={(v) => set("hideOn", v)}
          options={[
            { value: "none", label: "Phones and computers" },
            { value: "mobile", label: "Computers only" },
            { value: "desktop", label: "Phones only" },
          ]}
        />

        <Field
          label="Link name (optional)"
          error={errors["design.anchor"]}
          hint={
            value.anchor
              ? `Link to this section with /#${value.anchor}`
              : "For example: story. Then a button can link to /#story"
          }
        >
          <Input
            value={value.anchor}
            maxLength={40}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={!!errors["design.anchor"]}
            onChange={(e) => set("anchor", e.target.value.toLowerCase().replace(/\s+/g, "-"))}
            // "story " becomes "story-" while typing; drop dashes left at either end.
            onBlur={(e) => {
              const tidy = e.target.value.replace(/^-+|-+$/g, "");
              if (tidy !== value.anchor) set("anchor", tidy);
            }}
            placeholder="story"
          />
        </Field>

        {changes > 0 && (
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_DESIGN })}
            className="min-h-10 self-start text-sm font-medium text-accent-strong"
          >
            Reset to the built-in look
          </button>
        )}
      </div>
    </details>
  );
}
