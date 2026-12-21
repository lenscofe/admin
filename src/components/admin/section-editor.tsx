import { useState, type FocusEvent, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useDeleteSection, useSaveSection } from "@/api/hooks/content";
import { useDesignApi } from "@/api/hooks/settings";
import type { SectionDetail } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { IMAGE_SUPPORT, readDesign, readImageStyle } from "@/lib/content/design";
import { withPreviewUrls } from "@/lib/content/preview";
import { missingItemFields, SECTION_FIELDS } from "@/lib/content/section-fields";
import { LEAVE_FORM_STATE, useUnsavedChangesPrompt } from "@/lib/use-unsaved-changes";
import { DesignPanel } from "./design-panel";
import { FocalPoint } from "./focal-point";
import { ImagePlacement } from "./image-placement";
import { ImageUpload } from "./image-upload";
import { PreviewPane } from "./live-preview";
import { Switch } from "./switch";
import { SaveBar } from "./ui";

type Content = Record<string, unknown>;

const MAX_GALLERY = 9;

/**
 * Generic editor for one website section (homepage or a custom page). Fields come from SECTION_FIELDS; the API validates
 * the content against the section type's schema and returns field errors keyed like
 * "title" or "items.0.q". Image fields hold storage keys; `previews` maps keys to URLs.
 */
export function SectionEditor({
  section,
  products,
  backTo,
}: {
  section: SectionDetail;
  products: { slug: string; name: string; isActive?: boolean }[];
  /** Where to go after deleting: the Website screen of the section's page. */
  backTo: string;
}) {
  const navigate = useNavigate();
  const save = useSaveSection();
  const remove = useDeleteSection();
  const [content, setContent] = useState<Content>(section.content);
  const [visible, setVisible] = useState(section.visible);
  const [previews, setPreviews] = useState<Record<string, string>>(section.previews);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  /** The box being typed in, for the live preview. */
  const [field, setField] = useState<{ key: string; value: string } | null>(null);
  useUnsavedChangesPrompt(dirty);

  // Until the API has the design controls, hide them: an older API would drop them on save.
  const designApi = useDesignApi();
  const fields = (SECTION_FIELDS[section.type] ?? []).filter((f) => designApi || !(f.kind === "select" && f.newer));

  const set = (key: string, value: unknown) => {
    setContent((c) => ({ ...c, [key]: value }));
    setDirty(true);
    setStatus(null);
  };
  const str = (key: string) => (typeof content[key] === "string" ? (content[key] as string) : "");
  const addPreview = (key: string, url: string) => setPreviews((p) => ({ ...p, [key]: url }));

  function submit() {
    const missing = missingItemFields(fields, content);
    setErrors(missing);
    if (Object.keys(missing).length > 0) {
      setStatus({ ok: false, text: "Please check the highlighted fields." });
      return;
    }
    save.mutate(
      { id: section.id, content, visible },
      {
        onSuccess: () => {
          setDirty(false);
          setStatus({ ok: true, text: "Draft saved. Publish from the Website screen to go live." });
        },
        onError: (err) => {
          setErrors(fieldErrors(err));
          setStatus({ ok: false, text: errorMessage(err) });
        },
      },
    );
  }

  function onDelete() {
    if (!window.confirm("Delete this section? It disappears from the site when you publish.")) return;
    remove.mutate(section.id, {
      onSuccess: () => void navigate(backTo, { replace: true, state: LEAVE_FORM_STATE }),
      onError: (err) => setStatus({ ok: false, text: errorMessage(err) }),
    });
  }

  const previewImage = str("image") ? previews[str("image")] : undefined;
  const imageSupport = IMAGE_SUPPORT[section.type];
  const cover = section.type === "hero" && str("layout") === "cover";

  /** Follow the box in hand: which field it belongs to, and its words. (Listened to on the way up,
   * not in the capture phase: a change of state there makes React undo the typing.) */
  const follow = (e: FormEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    const key = el.closest<HTMLElement>("[data-field]")?.dataset.field;
    if (!key) return;
    // Only typed words can be found on the page; a list or a switch just goes to its part.
    const typed = el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === "text");
    const value = typed ? el.value : "";
    setField((f) => (f?.key === key && f.value === value ? f : { key, value }));
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:gap-6">
      <PreviewPane
        draft={{ section: { id: section.id, type: section.type, content: withPreviewUrls(content, previews) } }}
        field={field}
      />
      <div className="flex min-w-0 flex-col gap-4" onFocus={follow} onInput={follow}>
        {fields.map((f) => {
          const error = errors[f.key];
          switch (f.kind) {
            case "image":
              return (
                <div key={f.key} data-field={f.key} className="flex flex-col gap-1">
                  <ImageUpload
                    folder="site"
                    label={f.label}
                    previewUrl={str(f.key) ? (previews[str(f.key)] ?? null) : null}
                    onUploaded={(key, url) => {
                      addPreview(key, url);
                      set(f.key, key);
                    }}
                    onRemove={() => set(f.key, null)}
                  />
                  {error && (
                    <p role="alert" className="px-1 text-[13px] text-red-600">
                      {error}
                    </p>
                  )}
                </div>
              );
            case "text":
            case "link":
              return (
                <div key={f.key} data-field={f.key} className="rounded-[18px] bg-white px-4 py-3">
                  <Field label={f.label} error={error} hint={f.hint}>
                    <Input
                      value={str(f.key)}
                      aria-invalid={!!error}
                      onChange={(e) => set(f.key, e.target.value)}
                      placeholder={f.kind === "text" ? f.placeholder : "/beans/guji"}
                      {...(f.kind === "link" ? { autoCapitalize: "none", autoCorrect: "off", spellCheck: false } : {})}
                    />
                  </Field>
                </div>
              );
            case "textarea":
              return (
                <div key={f.key} data-field={f.key} className="rounded-[18px] bg-white px-4 py-3">
                  <Field label={f.label} error={error}>
                    <Textarea
                      value={str(f.key)}
                      aria-invalid={!!error}
                      onChange={(e) => set(f.key, e.target.value)}
                      rows={f.rows ?? 3}
                    />
                  </Field>
                </div>
              );
            case "select":
              return (
                <div key={f.key} data-field={f.key} className="rounded-[18px] bg-white px-4 py-3">
                  <Field label={f.label} error={error}>
                    <Select value={str(f.key)} onChange={(e) => set(f.key, e.target.value)}>
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              );
            case "product": {
              const value = str(f.key);
              // The website only shows coffees that are on sale, so only those can be picked.
              const onSale = products.filter((p) => p.isActive !== false);
              const saved = products.find((p) => p.slug === value);
              return (
                <div key={f.key} data-field={f.key} className="rounded-[18px] bg-white px-4 py-3">
                  <Field label={f.label} error={error}>
                    <Select value={value} onChange={(e) => set(f.key, e.target.value)}>
                      <option value="">First coffee in the shop</option>
                      {onSale.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.name}
                        </option>
                      ))}
                      {value && saved?.isActive === false && (
                        <option value={value}>{saved.name} (hidden from the shop: shows the first coffee)</option>
                      )}
                      {value && !saved && (
                        <option value={value}>
                          {products.length ? `${value} (removed: shows the first coffee)` : value}
                        </option>
                      )}
                    </Select>
                  </Field>
                </div>
              );
            }
            case "products": {
              const selected = Array.isArray(content[f.key]) ? (content[f.key] as string[]) : [];
              const known = new Set(products.map((p) => p.slug));
              const missing = selected.filter((slug) => !known.has(slug));
              return (
                <div key={f.key} data-field={f.key} className="rounded-[18px] bg-white p-4">
                  <p className="text-[13px] text-fog">{f.label}: none selected shows all active coffees</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[...products, ...missing.map((slug) => ({ slug, name: `${slug} (removed)` }))].map((p) => {
                      const on = selected.includes(p.slug);
                      return (
                        <button
                          key={p.slug}
                          type="button"
                          aria-pressed={on}
                          onClick={() => set(f.key, on ? selected.filter((s) => s !== p.slug) : [...selected, p.slug])}
                          className={`min-h-10 rounded-full border px-4 text-sm ${on ? "border-graphite bg-graphite text-white" : "border-silver"}`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                  {error && (
                    <p role="alert" className="mt-2 text-[13px] text-red-600">
                      {error}
                    </p>
                  )}
                </div>
              );
            }
            case "faq": {
              const items = Array.isArray(content[f.key]) ? (content[f.key] as { q: string; a: string }[]) : [];
              const update = (next: typeof items) => set(f.key, next);
              return (
                <div key={f.key} data-field={f.key} className="flex flex-col gap-2.5">
                  {items.map((item, i) => (
                    <div key={i} className="flex flex-col gap-2 rounded-[18px] bg-white p-4">
                      <Field label={`Question ${i + 1}`} error={errors[`${f.key}.${i}.q`]}>
                        <Input
                          value={item.q}
                          aria-invalid={!!errors[`${f.key}.${i}.q`]}
                          onChange={(e) => update(items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
                        />
                      </Field>
                      <Field label="Answer" error={errors[`${f.key}.${i}.a`]}>
                        <Textarea
                          rows={2}
                          value={item.a}
                          aria-invalid={!!errors[`${f.key}.${i}.a`]}
                          onChange={(e) => update(items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                        />
                      </Field>
                      <button
                        type="button"
                        onClick={() => update(items.filter((_, j) => j !== i))}
                        className="min-h-10 self-end text-sm text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {error && (
                    <p role="alert" className="px-1 text-[13px] text-red-600">
                      {error}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => update([...items, { q: "", a: "" }])}
                    className="min-h-12 rounded-2xl border-[1.5px] border-dashed border-[#AEAEB2] font-semibold"
                  >
                    + Add question
                  </button>
                </div>
              );
            }
            case "items": {
              type Item = Record<string, string>;
              const items = Array.isArray(content[f.key]) ? (content[f.key] as Item[]) : [];
              const update = (next: Item[]) => set(f.key, next);
              return (
                <div key={f.key} data-field={f.key} className="flex flex-col gap-2.5">
                  {items.map((item, i) => (
                    <div
                      key={i}
                      role="group"
                      aria-label={`${f.itemLabel} ${i + 1}`}
                      className="flex flex-col gap-2 rounded-[18px] bg-white p-4"
                    >
                      <p className="text-xs font-semibold tracking-wide text-fog">
                        {f.itemLabel.toUpperCase()} {i + 1}
                      </p>
                      {f.fields.map((field) => {
                        const errorKey = `${f.key}.${i}.${field.key}`;
                        const value = typeof item[field.key] === "string" ? item[field.key] : "";
                        const onChange = (next: string) =>
                          update(items.map((x, j) => (j === i ? { ...x, [field.key]: next } : x)));
                        return (
                          <Field key={field.key} label={field.label} error={errors[errorKey]}>
                            {field.kind === "textarea" ? (
                              <Textarea
                                rows={2}
                                value={value}
                                maxLength={field.maxLength}
                                placeholder={field.placeholder}
                                aria-invalid={!!errors[errorKey]}
                                onChange={(e) => onChange(e.target.value)}
                              />
                            ) : (
                              <Input
                                value={value}
                                maxLength={field.maxLength}
                                placeholder={field.placeholder}
                                aria-invalid={!!errors[errorKey]}
                                onChange={(e) => onChange(e.target.value)}
                              />
                            )}
                          </Field>
                        );
                      })}
                      <button
                        type="button"
                        aria-label={`Remove ${f.itemLabel.toLowerCase()} ${i + 1}`}
                        onClick={() => update(items.filter((_, j) => j !== i))}
                        className="min-h-10 self-end text-sm text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {error && (
                    <p role="alert" className="px-1 text-[13px] text-red-600">
                      {error}
                    </p>
                  )}
                  {items.length < f.max ? (
                    <button
                      type="button"
                      onClick={() => update([...items, Object.fromEntries(f.fields.map((x) => [x.key, ""]))])}
                      className="min-h-12 rounded-2xl border-[1.5px] border-dashed border-[#AEAEB2] font-semibold"
                    >
                      {f.addLabel}
                    </button>
                  ) : (
                    <p className="px-1 text-[13px] text-fog">
                      Up to {f.max} {f.label.toLowerCase()}.
                    </p>
                  )}
                </div>
              );
            }
            case "gallery": {
              const images = Array.isArray(content[f.key])
                ? (content[f.key] as { image: string; alt: string; focusX?: number; focusY?: number }[])
                : [];
              const update = (next: typeof images) => set(f.key, next);
              return (
                <div key={f.key} data-field={f.key} className="flex flex-col gap-2.5">
                  {images.map((img, i) => (
                    <div key={`${img.image}-${i}`} className="flex flex-col gap-2 rounded-[18px] bg-white pb-3">
                      <ImageUpload
                        folder="site"
                        label={`Photo ${i + 1}`}
                        previewUrl={previews[img.image] ?? null}
                        onUploaded={(key, url) => {
                          addPreview(key, url);
                          update(images.map((x, j) => (j === i ? { ...x, image: key } : x)));
                        }}
                        onRemove={() => update(images.filter((_, j) => j !== i))}
                      />
                      {designApi && previews[img.image] && (
                        <div className="px-4">
                          <p className="mb-1.5 text-[13px] text-fog">Focus point: tap what must stay in view</p>
                          <FocalPoint
                            compact
                            src={previews[img.image]}
                            x={img.focusX ?? 50}
                            y={img.focusY ?? 50}
                            label={`Photo ${i + 1} focus point`}
                            onChange={(x, y) =>
                              update(images.map((p, j) => (j === i ? { ...p, focusX: x, focusY: y } : p)))
                            }
                          />
                        </div>
                      )}
                      <div className="px-4">
                        <Field label="Describe the photo (for screen readers)" error={errors[`${f.key}.${i}.alt`]}>
                          <Input
                            value={img.alt}
                            maxLength={120}
                            onChange={(e) =>
                              update(images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))
                            }
                          />
                        </Field>
                      </div>
                    </div>
                  ))}
                  {error && (
                    <p role="alert" className="px-1 text-[13px] text-red-600">
                      {error}
                    </p>
                  )}
                  {images.length < MAX_GALLERY && (
                    <ImageUpload
                      folder="site"
                      label="Add a photo"
                      previewUrl={null}
                      onUploaded={(key, url) => {
                        addPreview(key, url);
                        update([...images, { image: key, alt: "", focusX: 50, focusY: 50 }]);
                      }}
                    />
                  )}
                </div>
              );
            }
            default:
              return null;
          }
        })}

        {designApi === false && (
          <p className="rounded-[18px] bg-white px-4 py-3 text-[13px] text-fog">
            Layout, design and photo placement controls appear here once the API update is live.
          </p>
        )}
        {designApi && imageSupport && previewImage && (
          <ImagePlacement
            previewUrl={previewImage}
            value={readImageStyle(content.imageStyle)}
            onChange={(next) => set("imageStyle", next)}
            options={{ shape: imageSupport.shape && !cover, size: imageSupport.size && !cover, cover }}
          />
        )}
        {designApi && section.type === "hero" && cover && !previewImage && (
          <p className="rounded-[18px] bg-white px-4 py-3 text-[13px] text-fog">
            Upload a hero image for the full-screen layout. Until then the centred layout is shown.
          </p>
        )}

        {designApi && (
          <DesignPanel
            type={section.type}
            value={readDesign(content.design)}
            onChange={(next) => set("design", next)}
            hideBackground={section.type === "hero" && cover && !!previewImage}
            previews={previews}
            onPreview={addPreview}
            errors={errors}
          />
        )}

        <div className="flex items-center justify-between gap-4 rounded-[18px] bg-white p-4">
          <span className="text-[16px]">Show on website</span>
          <Switch
            checked={visible}
            label="Show on website"
            onChange={(next) => {
              setVisible(next);
              setDirty(true);
              setStatus(null);
            }}
          />
        </div>

        <button
          type="button"
          onClick={onDelete}
          disabled={remove.isPending}
          className="min-h-12 w-full rounded-[14px] bg-white text-[16px] font-medium text-red-700 disabled:opacity-50"
        >
          {remove.isPending ? "Deleting…" : "Delete section"}
        </button>

        <SaveBar
          error={status ? !status.ok : false}
          status={status?.text ?? (dirty ? "Unsaved changes" : "No changes")}
        >
          <Button onClick={submit} disabled={save.isPending || !dirty} size="sm" className="min-h-10 px-5">
            {save.isPending ? "Saving…" : "Save draft"}
          </Button>
        </SaveBar>
      </div>
    </div>
  );
}
