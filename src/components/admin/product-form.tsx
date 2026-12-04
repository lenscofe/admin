import { useState } from "react";
import { useNavigate } from "react-router";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useSaveProduct } from "@/api/hooks/products";
import type { AdminProduct, ProductInput, Roast } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { centsToEtbInput, formatGrams, tryParseEtbToCents } from "@/lib/money";
import { LEAVE_FORM_STATE, useUnsavedChangesPrompt } from "@/lib/use-unsaved-changes";
import { slugify } from "@/lib/utils";
import { ImageUpload } from "./image-upload";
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
    },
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
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-5"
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
        <Field label="Web address" hint={`lenscoffee.et/beans/${v.slug || "…"}`} error={errors.slug}>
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
          <Select value={v.roast} onChange={(e) => set("roast", e.target.value as Roast)}>
            <option value="light">Light</option>
            <option value="medium">Medium</option>
            <option value="dark">Dark</option>
          </Select>
        </Field>
        <Field label="Region" error={errors.region}>
          <Input
            value={v.region}
            aria-invalid={!!errors.region}
            maxLength={80}
            onChange={(e) => set("region", e.target.value)}
            placeholder="Guji Zone, Oromia"
          />
        </Field>
        <Field label="Process" error={errors.process}>
          <Input
            value={v.process}
            maxLength={40}
            onChange={(e) => set("process", e.target.value)}
            placeholder="Washed"
          />
        </Field>
        <Field label="Altitude" error={errors.altitude}>
          <Input
            value={v.altitude}
            maxLength={40}
            onChange={(e) => set("altitude", e.target.value)}
            placeholder="1,900–2,200 m"
          />
        </Field>
        <Field label="Variety" error={errors.variety}>
          <Input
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

      <div className="flex items-center justify-between gap-4 rounded-[18px] bg-white p-4">
        <span className="text-[16px]">Show on website & Mini App</span>
        <Switch checked={v.isActive} onChange={(next) => set("isActive", next)} label="Show on website" />
      </div>

      <SaveBar
        error={message ? !message.ok : false}
        status={message?.text ?? (dirty ? "Unsaved changes" : id ? "Edit and save to update the site." : "New coffee")}
      >
        <Button type="submit" size="sm" className="min-h-10 px-5" disabled={save.isPending || (!!id && !dirty)}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </SaveBar>
    </form>
  );
}
