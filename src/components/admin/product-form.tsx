import { Fragment, useState, type FocusEvent } from "react";
import { useNavigate } from "react-router";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useSaveProduct } from "@/api/hooks/products";
import type { AdminProduct, ProductInput, Roast } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { env } from "@/env";
import { centsToEtbInput, formatGrams, tryParseEtbToCents } from "@/lib/money";
import {
  BAG_WORDS,
  detailsErrors,
  EMPTY_DETAILS,
  FLAVOUR_SCALES,
  MAX_BREW_STEPS,
  MAX_DETAIL_PHOTOS,
  toDetailsForm,
  toDetailsInput,
  type DetailsForm,
} from "@/lib/products/details";
import { LEAVE_FORM_STATE, useUnsavedChangesPrompt } from "@/lib/use-unsaved-changes";
import { cn, slugify } from "@/lib/utils";
import { ImageUpload } from "./image-upload";
import { PreviewPane } from "./live-preview";
import { Switch } from "./switch";
import { SaveBar } from "./ui";

interface VariantValue {
  id?: string;
  sizeGrams: number;
  priceEtb: string;
  stock: number;
  isActive: boolean;
}

interface FormValue {
  name: string;
  slug: string;
  roast: Roast;
  region: string;
  process: string;
  altitude: string;
  variety: string;
  tagline: string;
  /** Comma-separated in the form; an array in the API. */
  tastingNotes: string;
  description: string;
  bagColor: string;
  imageKey: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  variants: VariantValue[];
  details: DetailsForm;
}

const EMPTY: FormValue = {
  name: "",
  slug: "",
  roast: "medium",
  region: "",
  process: "",
  altitude: "",
  variety: "",
  tagline: "",
  tastingNotes: "",
  description: "",
  bagColor: "#2A1A12",
  imageKey: "",
  imageUrl: null,
  sortOrder: 10,
  isActive: true,
  variants: [
    { sizeGrams: 250, priceEtb: "", stock: 0, isActive: true },
    { sizeGrams: 500, priceEtb: "", stock: 0, isActive: true },
    { sizeGrams: 1000, priceEtb: "", stock: 0, isActive: true },
  ],
  details: EMPTY_DETAILS,
};

function toFormValue(p: AdminProduct | null): FormValue {
  if (!p) return EMPTY;
  return {
    name: p.name,
    slug: p.slug,
    roast: p.roast,
    region: p.region,
    process: p.process ?? "",
    altitude: p.altitude ?? "",
    variety: p.variety ?? "",
    tagline: p.tagline,
    tastingNotes: p.tastingNotes.join(", "),
    description: p.description,
    bagColor: p.bagColor,
    imageKey: p.imageKey ?? "",
    imageUrl: p.imageUrl,
    sortOrder: p.sortOrder,
    isActive: p.isActive,
    // Sizes switched off in the past are kept for order history; adding the size again revives it.
    variants: p.variants
      .filter((v) => v.isActive)
      .map((v) => ({
        id: v.id,
        sizeGrams: v.sizeGrams,
        priceEtb: centsToEtbInput(v.priceCents),
        stock: v.stock,
        isActive: v.isActive,
      })),
    details: toDetailsForm(p.details),
  };
}

/** Converts the form to the API body. Returns field errors instead when prices can't be read. */
function toInput(v: FormValue): { input: ProductInput } | { errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const variants = v.variants.map((x, i) => {
    const priceCents = tryParseEtbToCents(x.priceEtb);
    if (priceCents === null || priceCents < 1)
      errors[`variants.${i}.priceCents`] = "Enter a price like 1250 or 1250.50";
    return { id: x.id, sizeGrams: x.sizeGrams, priceCents: priceCents ?? 0, stock: x.stock, isActive: x.isActive };
  });
  if (variants.length === 0) errors.variants = "Add at least one size";
  Object.assign(errors, detailsErrors(v.details));
  if (Object.keys(errors).length > 0) return { errors };

  const orNull = (s: string) => (s.trim() ? s.trim() : null);
  return {
    input: {
      name: v.name.trim(),
      slug: v.slug.trim(),
      roast: v.roast,
      region: v.region.trim(),
      process: orNull(v.process),
      altitude: orNull(v.altitude),
      variety: orNull(v.variety),
      tagline: v.tagline.trim(),
      tastingNotes: v.tastingNotes
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      description: v.description.trim(),
      bagColor: v.bagColor,
      imageKey: orNull(v.imageKey),
      sortOrder: v.sortOrder,
      isActive: v.isActive,
      variants,
      details: toDetailsInput(v.details),
    },
  };
}

/** The coffee as the website gets it, from the form as it is now (for the live preview). */
function toPreview(v: FormValue): Record<string, unknown> {
  return {
    ...v,
    id: "preview",
    slug: v.slug || "preview",
    tastingNotes: v.tastingNotes.split(","),
    details: toDetailsInput(v.details),
    variants: v.variants.filter((x) => x.isActive).map(({ sizeGrams }) => ({ sizeGrams })),
    fromPriceCents: null,
  };
}

export function ProductForm({ product, initialMessage }: { product: AdminProduct | null; initialMessage?: string }) {
  const navigate = useNavigate();
  const save = useSaveProduct();
  const id = product?.id ?? null;
  const [baseline, setBaseline] = useState(() => toFormValue(product));
  const [v, setV] = useState(baseline);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    initialMessage ? { ok: true, text: initialMessage } : null,
  );
  const set = <K extends keyof FormValue>(k: K, val: FormValue[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setMessage(null);
  };
  const setDetail = <K extends keyof DetailsForm>(k: K, val: DetailsForm[K]) => {
    setV((p) => ({ ...p, details: { ...p.details, [k]: val } }));
    setMessage(null);
  };
  /** Gallery storage key → public URL, for thumbnails. Grows as photos are uploaded. */
  const [previews, setPreviews] = useState<Record<string, string>>(() => product?.detailPreviews ?? {});
  const d = v.details;
  // An older API would drop the bag's words on save: hidden until it knows them.
  const bagApi = !product || "bag" in product.details;
  /** The box in hand, by its name: the preview turns the bag to the side it is printed on. */
  const [field, setField] = useState<string | null>(null);
  const follow = (e: FocusEvent<HTMLElement>) => {
    const name = (e.target as Partial<HTMLInputElement>).name;
    if (name) setField(name);
  };
  const firstError = (prefix: string) => Object.entries(errors).find(([k]) => k.startsWith(prefix))?.[1];

  const dirty = JSON.stringify(v) !== JSON.stringify(baseline);
  useUnsavedChangesPrompt(dirty);

  function submit() {
    setErrors({});
    setMessage(null);
    const result = toInput(v);
    if ("errors" in result) {
      setErrors(result.errors);
      setMessage({ ok: false, text: "Please check the highlighted fields." });
      return;
    }
    save.mutate(
      { id, input: result.input },
      {
        onSuccess: (saved) => {
          if (!id) {
            void navigate(`/products/${saved.id}`, {
              replace: true,
              state: { ...LEAVE_FORM_STATE, message: "Coffee added. The website is updated." },
            });
            return;
          }
          const next = toFormValue(saved);
          setBaseline(next);
          setV(next);
          setPreviews((p) => ({ ...p, ...saved.detailPreviews }));
          setMessage({ ok: true, text: "Saved. The website is updated." });
        },
        onError: (err) => {
          setErrors(fieldErrors(err));
          setMessage({ ok: false, text: errorMessage(err) });
        },
      },
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] xl:gap-6">
      <PreviewPane draft={{ coffee: toPreview(v) }} field={field ? { key: field, value: "" } : null} />
      <form
        onFocus={follow}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex min-w-0 flex-col gap-5"
      >
        <ImageUpload
          folder="products"
          label="Product photo"
          previewUrl={v.imageUrl}
          onUploaded={(key, url) => {
            setV((p) => ({ ...p, imageKey: key, imageUrl: url }));
            setMessage(null);
          }}
          onRemove={() => setV((p) => ({ ...p, imageKey: "", imageUrl: null }))}
        />
        {errors.imageKey && (
          <p role="alert" className="-mt-3 px-1 text-[13px] text-red-600">
            {errors.imageKey}
          </p>
        )}

        <section className="grid gap-4 rounded-[18px] bg-white p-5 md:grid-cols-2">
          <Field label="Name" error={errors.name}>
            <Input
              name="name"
              value={v.name}
              aria-invalid={!!errors.name}
              maxLength={60}
              onChange={(e) => {
                const name = e.target.value;
                setV((p) => ({ ...p, name, slug: id ? p.slug : slugify(name) }));
                setMessage(null);
              }}
              required
            />
          </Field>
          <Field label="Web address" hint={`${new URL(env.webUrl).host}/beans/${v.slug || "…"}`} error={errors.slug}>
            <Input
              value={v.slug}
              aria-invalid={!!errors.slug}
              maxLength={60}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => set("slug", e.target.value.toLowerCase())}
              required
            />
          </Field>
          <Field label="Roast" error={errors.roast}>
            <Select name="roast" value={v.roast} onChange={(e) => set("roast", e.target.value as Roast)}>
              <option value="light">Light</option>
              <option value="medium">Medium</option>
              <option value="dark">Dark</option>
            </Select>
          </Field>
          <Field label="Region" error={errors.region}>
            <Input
              name="region"
              value={v.region}
              aria-invalid={!!errors.region}
              maxLength={80}
              onChange={(e) => set("region", e.target.value)}
              placeholder="Guji Zone, Oromia"
            />
          </Field>
          <Field label="Process" error={errors.process}>
            <Input
              name="process"
              value={v.process}
              maxLength={40}
              onChange={(e) => set("process", e.target.value)}
              placeholder="Washed"
            />
          </Field>
          <Field label="Altitude" error={errors.altitude}>
            <Input
              name="altitude"
              value={v.altitude}
              maxLength={40}
              onChange={(e) => set("altitude", e.target.value)}
              placeholder="1,900–2,200 m"
            />
          </Field>
          <Field label="Variety" error={errors.variety}>
            <Input
              name="variety"
              value={v.variety}
              maxLength={60}
              onChange={(e) => set("variety", e.target.value)}
              placeholder="Heirloom"
            />
          </Field>
          <Field label="Tagline (on tiles)" error={errors.tagline}>
            <Input
              value={v.tagline}
              maxLength={80}
              onChange={(e) => set("tagline", e.target.value)}
              placeholder="Jasmine. Bergamot. Lemon."
            />
          </Field>
          <Field
            label="Tasting notes"
            hint="Separate with commas, up to 6"
            error={errors.tastingNotes ?? Object.entries(errors).find(([k]) => k.startsWith("tastingNotes."))?.[1]}
            className="md:col-span-2"
          >
            <Input
              value={v.tastingNotes}
              onChange={(e) => set("tastingNotes", e.target.value)}
              placeholder="Jasmine, Bergamot, Lemon"
            />
          </Field>
          <Field label="Description" className="md:col-span-2" error={errors.description}>
            <Textarea
              value={v.description}
              maxLength={2000}
              onChange={(e) => set("description", e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Bag colour" error={errors.bagColor}>
            <div className="flex gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(v.bagColor) ? v.bagColor : "#000000"}
                onChange={(e) => set("bagColor", e.target.value)}
                className="h-12 w-14 shrink-0 rounded-xl border border-silver"
                aria-label="Pick bag colour"
              />
              <Input
                name="bagColor"
                value={v.bagColor}
                aria-invalid={!!errors.bagColor}
                onChange={(e) => set("bagColor", e.target.value)}
              />
            </div>
          </Field>
          <Field label="Order on page" hint="Lower numbers show first" error={errors.sortOrder}>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={999}
              value={v.sortOrder}
              onChange={(e) => set("sortOrder", Math.max(0, Math.trunc(Number(e.target.value) || 0)))}
            />
          </Field>
        </section>

        {bagApi && (
          <section aria-labelledby="bag-title" className="grid gap-4 rounded-[18px] bg-white p-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <h2 id="bag-title" className="text-[17px] font-semibold">
                Text on the bag
              </h2>
              <p className="text-[13px] text-fog">
                Leave a box empty for the words shown in it, or type a dash (-) to leave that line off the bag. The
                facts on the back come from the region, altitude, process and variety above.
              </p>
            </div>
            {BAG_WORDS.map((side) => (
              <Fragment key={side.title}>
                <h3 className="text-[15px] font-semibold md:col-span-2">{side.title}</h3>
                {side.words.map((w) => (
                  <Field
                    key={w.key}
                    label={w.label}
                    error={errors[`details.bag.${w.key}`]}
                    className={w.key === "storage" ? "md:col-span-2" : undefined}
                  >
                    <Input
                      name={`bag.${w.key}`}
                      value={d.bag[w.key]}
                      maxLength={w.max}
                      aria-invalid={!!errors[`details.bag.${w.key}`]}
                      onChange={(e) => setDetail("bag", { ...d.bag, [w.key]: e.target.value })}
                      placeholder={w.standard(v)}
                    />
                  </Field>
                ))}
              </Fragment>
            ))}
          </section>
        )}

        <section className="rounded-[18px] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[17px] font-semibold">Sizes, prices & stock</h2>
            {v.variants.length < 6 && (
              <button
                type="button"
                onClick={() =>
                  set("variants", [...v.variants, { sizeGrams: 250, priceEtb: "", stock: 0, isActive: true }])
                }
                className="min-h-10 text-[15px] text-accent-strong"
              >
                + Add size
              </button>
            )}
          </div>
          {errors.variants && (
            <p role="alert" className="mb-2 text-[13px] text-red-600">
              {errors.variants}
            </p>
          )}
          <div className="flex flex-col gap-3">
            {v.variants.map((variant, i) => {
              const update = (patch: Partial<VariantValue>) =>
                set(
                  "variants",
                  v.variants.map((x, j) => (j === i ? { ...x, ...patch } : x)),
                );
              return (
                <div
                  key={variant.id ?? `new-${i}`}
                  className="grid grid-cols-2 items-end gap-3 rounded-2xl bg-mist p-3 md:grid-cols-[1fr_1fr_1fr_auto_auto]"
                >
                  <Field label="Size (grams)" error={errors[`variants.${i}.sizeGrams`]}>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={50}
                      value={variant.sizeGrams}
                      onChange={(e) => update({ sizeGrams: Math.trunc(Number(e.target.value) || 0) })}
                    />
                  </Field>
                  <Field label="Price (ETB)" error={errors[`variants.${i}.priceCents`]}>
                    <Input
                      inputMode="decimal"
                      value={variant.priceEtb}
                      aria-invalid={!!errors[`variants.${i}.priceCents`]}
                      placeholder="1250"
                      onChange={(e) => update({ priceEtb: e.target.value })}
                    />
                  </Field>
                  <Field label="Stock (bags)" error={errors[`variants.${i}.stock`]}>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={variant.stock}
                      onChange={(e) => update({ stock: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })}
                    />
                  </Field>
                  <div className="flex min-h-12 items-center gap-2 text-[13px] text-fog">
                    <Switch
                      checked={variant.isActive}
                      onChange={(next) => update({ isActive: next })}
                      label={`Sell ${formatGrams(variant.sizeGrams)}`}
                    />
                    On sale
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "variants",
                        v.variants.filter((_, j) => j !== i),
                      )
                    }
                    className="min-h-12 px-2 text-sm text-red-700"
                    aria-label={`Remove ${formatGrams(variant.sizeGrams)}`}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="details-title" className="grid gap-4 rounded-[18px] bg-white p-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <h2 id="details-title" className="text-[17px] font-semibold">
              Story & details
            </h2>
            <p className="text-[13px] text-fog">Shown on the coffee&apos;s own page. Everything here is optional.</p>
          </div>
          <Field label="Story headline" error={errors["details.storyTitle"]} className="md:col-span-2">
            <Input
              value={d.storyTitle}
              maxLength={100}
              aria-invalid={!!errors["details.storyTitle"]}
              onChange={(e) => setDetail("storyTitle", e.target.value)}
              placeholder="Grown by smallholders in the highlands of Guji"
            />
          </Field>
          <Field label="Producer" error={errors["details.producer"]}>
            <Input
              value={d.producer}
              maxLength={100}
              aria-invalid={!!errors["details.producer"]}
              onChange={(e) => setDetail("producer", e.target.value)}
              placeholder="Hambela cooperative"
            />
          </Field>
          <Field label="Harvest" error={errors["details.harvest"]}>
            <Input
              value={d.harvest}
              maxLength={40}
              aria-invalid={!!errors["details.harvest"]}
              onChange={(e) => setDetail("harvest", e.target.value)}
              placeholder="November–January"
            />
          </Field>
          <div className="flex flex-col gap-3 md:col-span-2">
            {FLAVOUR_SCALES.map((scale) => (
              <ScaleInput
                key={scale.key}
                name={`scale-${scale.key}`}
                label={scale.label}
                value={d[scale.key]}
                error={errors[`details.${scale.key}`]}
                onChange={(next) => setDetail(scale.key, next)}
              />
            ))}
          </div>
          <Field
            label="Brew methods"
            hint="Separate with commas, up to 6"
            error={errors["details.brewMethods"] ?? firstError("details.brewMethods.")}
            className="md:col-span-2"
          >
            <Input
              name="brewMethods"
              value={d.brewMethods}
              onChange={(e) => setDetail("brewMethods", e.target.value)}
              placeholder="Pour-over, French press, Espresso"
            />
          </Field>
        </section>

        <section aria-labelledby="brew-guide-title" className="rounded-[18px] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 id="brew-guide-title" className="text-[17px] font-semibold">
              Brew guide
            </h2>
            {d.brewGuide.length < MAX_BREW_STEPS && (
              <button
                type="button"
                onClick={() => setDetail("brewGuide", [...d.brewGuide, { value: "", label: "" }])}
                className="min-h-10 text-[15px] text-accent-strong"
              >
                + Add step
              </button>
            )}
          </div>
          <p className="mb-3 text-[13px] text-fog">
            Up to 6 steps, like &ldquo;18 g · Coffee, medium-fine grind&rdquo;. Leave empty to show the standard
            pour-over recipe.
          </p>
          {errors["details.brewGuide"] && (
            <p role="alert" className="mb-2 text-[13px] text-red-600">
              {errors["details.brewGuide"]}
            </p>
          )}
          <div className="flex flex-col gap-3">
            {d.brewGuide.map((step, i) => {
              const update = (patch: Partial<DetailsForm["brewGuide"][number]>) =>
                setDetail(
                  "brewGuide",
                  d.brewGuide.map((x, j) => (j === i ? { ...x, ...patch } : x)),
                );
              return (
                <div
                  key={i}
                  role="group"
                  aria-label={`Step ${i + 1}`}
                  className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-3 rounded-2xl bg-mist p-3 md:grid-cols-[1fr_2fr_auto]"
                >
                  <Field label="Value" error={errors[`details.brewGuide.${i}.value`]}>
                    <Input
                      value={step.value}
                      maxLength={20}
                      aria-invalid={!!errors[`details.brewGuide.${i}.value`]}
                      placeholder={["18 g", "300 ml", "3:30"][i] ?? ""}
                      onChange={(e) => update({ value: e.target.value })}
                    />
                  </Field>
                  <Field label="Label" error={errors[`details.brewGuide.${i}.label`]}>
                    <Input
                      value={step.label}
                      maxLength={80}
                      aria-invalid={!!errors[`details.brewGuide.${i}.label`]}
                      placeholder={["Coffee, medium-fine grind", "Water at 94 °C", "Total brew time"][i] ?? ""}
                      onChange={(e) => update({ label: e.target.value })}
                    />
                  </Field>
                  <button
                    type="button"
                    onClick={() =>
                      setDetail(
                        "brewGuide",
                        d.brewGuide.filter((_, j) => j !== i),
                      )
                    }
                    className="col-span-2 min-h-10 justify-self-end px-2 text-sm text-red-700 md:col-span-1 md:mt-[25px] md:min-h-12"
                    aria-label={`Remove step ${i + 1}`}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="photos-title" className="flex flex-col gap-2.5">
          <div className="px-1">
            <h2 id="photos-title" className="text-[17px] font-semibold">
              Photo gallery
            </h2>
            <p className="text-[13px] text-fog">Up to {MAX_DETAIL_PHOTOS} more photos for the coffee&apos;s page.</p>
          </div>
          {d.gallery.map((img, i) => (
            <div key={`${img.image}-${i}`} className="flex flex-col gap-2 rounded-[18px] bg-white pb-3">
              <ImageUpload
                folder="products"
                label={`Photo ${i + 1}`}
                previewUrl={previews[img.image] ?? null}
                onUploaded={(key, url) => {
                  setPreviews((p) => ({ ...p, [key]: url }));
                  // Functional update: the upload may finish after other edits.
                  setV((p) => ({
                    ...p,
                    details: {
                      ...p.details,
                      gallery: p.details.gallery.map((x, j) => (j === i ? { ...x, image: key } : x)),
                    },
                  }));
                  setMessage(null);
                }}
                onRemove={() =>
                  setDetail(
                    "gallery",
                    d.gallery.filter((_, j) => j !== i),
                  )
                }
              />
              <div className="px-4">
                <Field
                  label="Describe the photo (for screen readers)"
                  error={errors[`details.gallery.${i}.alt`] ?? errors[`details.gallery.${i}.image`]}
                >
                  <Input
                    value={img.alt}
                    maxLength={120}
                    onChange={(e) =>
                      setDetail(
                        "gallery",
                        d.gallery.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)),
                      )
                    }
                  />
                </Field>
              </div>
            </div>
          ))}
          {errors["details.gallery"] && (
            <p role="alert" className="px-1 text-[13px] text-red-600">
              {errors["details.gallery"]}
            </p>
          )}
          {d.gallery.length < MAX_DETAIL_PHOTOS && (
            <ImageUpload
              folder="products"
              label="Add a photo"
              previewUrl={null}
              onUploaded={(key, url) => {
                setPreviews((p) => ({ ...p, [key]: url }));
                setV((p) => ({
                  ...p,
                  details: { ...p.details, gallery: [...p.details.gallery, { image: key, alt: "" }] },
                }));
                setMessage(null);
              }}
            />
          )}
        </section>

        <div className="flex items-center justify-between gap-4 rounded-[18px] bg-white p-4">
          <span className="text-[16px]">Show on website & Mini App</span>
          <Switch checked={v.isActive} onChange={(next) => set("isActive", next)} label="Show on website" />
        </div>

        <SaveBar
          error={message ? !message.ok : false}
          status={
            message?.text ?? (dirty ? "Unsaved changes" : id ? "Edit and save to update the site." : "New coffee")
          }
        >
          <Button type="submit" size="sm" className="min-h-10 px-5" disabled={save.isPending || (!!id && !dirty)}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </SaveBar>
      </form>
    </div>
  );
}

const SCALE_OPTIONS = [0, 1, 2, 3, 4, 5] as const;

/** A 0–5 flavour scale as a row of radio buttons. 0 means "not set". */
function ScaleInput({
  name,
  label,
  value,
  error,
  onChange,
}: {
  name: string;
  label: string;
  value: number;
  error?: string;
  onChange: (next: number) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5 md:flex-row md:items-center md:gap-4">
      <legend className="float-left text-[13px] text-fog md:w-24 md:shrink-0">{label}</legend>
      <div className="flex w-full max-w-[400px] rounded-xl bg-mist p-1">
        {SCALE_OPTIONS.map((n) => (
          <label key={n} className={cn("relative flex", n === 0 ? "flex-[1.8]" : "flex-1")}>
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex min-h-10 w-full cursor-pointer items-center justify-center rounded-[10px] text-sm whitespace-nowrap text-fog transition-colors",
                "peer-checked:bg-white peer-checked:font-semibold peer-checked:text-graphite peer-checked:shadow-sm",
                "peer-focus-visible:ring-2 peer-focus-visible:ring-graphite",
              )}
            >
              {n === 0 ? "Not set" : n}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <span role="alert" className="text-[13px] text-red-600">
          {error}
        </span>
      )}
    </fieldset>
  );
}
