import { useState } from "react";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useSaveFooter } from "@/api/hooks/settings";
import type { ShopSettings } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useUnsavedChangesPrompt } from "@/lib/use-unsaved-changes";
import { Switch } from "./switch";
import { SaveBar } from "./ui";

type Footer = ShopSettings["footer"];
type Column = Footer["columns"][number];

const MAX_COLUMNS = 3;
const MAX_LINKS = 8;
const LINK_HINT = "A page like /story, a section like /#beans, or a full https:// link";

const group = "flex flex-col gap-4 rounded-[18px] bg-white p-5";
const heading = "text-xs font-semibold tracking-wide text-fog";
const small = "min-h-10 px-2 text-sm";

/** Edits the website footer (shop settings → footer). Live as soon as it is saved. */
export function FooterForm({ initial }: { initial: ShopSettings }) {
  const save = useSaveFooter();
  const [baseline, setBaseline] = useState<Footer>(initial.footer);
  const [f, setF] = useState<Footer>(initial.footer);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(baseline);
  useUnsavedChangesPrompt(dirty);

  const set = <K extends keyof Footer>(k: K, v: Footer[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setStatus(null);
  };
  const setColumns = (next: Column[]) => set("columns", next);
  const setColumn = (i: number, next: Column) => setColumns(f.columns.map((c, j) => (j === i ? next : c)));
  const move = <T,>(list: T[], i: number, by: -1 | 1): T[] => {
    const j = i + by;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };

  async function submit() {
    // Local check so staff see which link is incomplete before the API answers.
    const local: Record<string, string> = {};
    f.columns.forEach((c, i) => {
      if (!c.title.trim()) local[`footer.columns.${i}.title`] = "Required";
      c.links.forEach((l, j) => {
        if (!l.label.trim()) local[`footer.columns.${i}.links.${j}.label`] = "Required";
        if (!l.href.trim()) local[`footer.columns.${i}.links.${j}.href`] = "Required";
      });
    });
    setErrors(local);
    if (Object.keys(local).length) {
      setStatus({ ok: false, text: "Please check the highlighted fields." });
      return;
    }
    setBusy(true);
    try {
      // Saves only the footer: Shop info changes made meanwhile on another screen are kept.
      const saved = await save.mutateAsync(f);
      setBaseline(saved.footer);
      setF(saved.footer);
      setStatus({ ok: true, text: "Saved. The website footer is updated." });
    } catch (err) {
      // The API names fields from the footer itself ("columns.0.title"); the form uses "footer." keys.
      setErrors(Object.fromEntries(Object.entries(fieldErrors(err)).map(([k, v]) => [`footer.${k}`, v])));
      setStatus({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-5"
    >
      <section className={group}>
        <h2 className={heading}>MESSAGE</h2>
        <Field label="Big headline (press Enter for a new line)" error={errors["footer.headline"]}>
          <Textarea rows={2} maxLength={100} value={f.headline} onChange={(e) => set("headline", e.target.value)} />
        </Field>
        <Field label="Text under the headline" error={errors["footer.text"]}>
          <Textarea rows={2} maxLength={240} value={f.text} onChange={(e) => set("text", e.target.value)} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Button label (empty = no button)" error={errors["footer.buttonLabel"]}>
            <Input maxLength={30} value={f.buttonLabel} onChange={(e) => set("buttonLabel", e.target.value)} />
          </Field>
          <Field
            label="Button link"
            error={errors["footer.buttonHref"]}
            hint="Leave empty to open the Telegram Mini App"
          >
            <Input
              value={f.buttonHref}
              maxLength={300}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="https://t.me/…"
              onChange={(e) => set("buttonHref", e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className={group}>
        <h2 className={heading}>LINK COLUMNS</h2>
        <p className="-mt-2 text-[13px] text-fog">
          Up to {MAX_COLUMNS} columns. The About (your pages) and Follow (socials) columns are added automatically when
          switched on below.
        </p>
        {f.columns.map((col, i) => (
          <div
            key={i}
            role="group"
            aria-label={`Column ${i + 1}`}
            className="flex flex-col gap-3 rounded-2xl bg-mist p-3.5"
          >
            <div className="flex flex-wrap items-end gap-2">
              <Field
                label={`Column ${i + 1} title`}
                error={errors[`footer.columns.${i}.title`]}
                className="min-w-0 flex-1"
              >
                <Input
                  maxLength={30}
                  value={col.title}
                  aria-invalid={!!errors[`footer.columns.${i}.title`]}
                  onChange={(e) => setColumn(i, { ...col, title: e.target.value })}
                />
              </Field>
              <div className="flex">
                <button
                  type="button"
                  className={small}
                  disabled={i === 0}
                  aria-label={`Move column ${i + 1} left`}
                  onClick={() => setColumns(move(f.columns, i, -1))}
                >
                  ←
                </button>
                <button
                  type="button"
                  className={small}
                  disabled={i === f.columns.length - 1}
                  aria-label={`Move column ${i + 1} right`}
                  onClick={() => setColumns(move(f.columns, i, 1))}
                >
                  →
                </button>
                <button
                  type="button"
                  className={`${small} text-red-700`}
                  onClick={() => setColumns(f.columns.filter((_, j) => j !== i))}
                >
                  Remove column
                </button>
              </div>
            </div>

            {col.links.map((l, j) => {
              const key = `footer.columns.${i}.links.${j}`;
              const setLink = (next: Partial<typeof l>) =>
                setColumn(i, { ...col, links: col.links.map((x, k) => (k === j ? { ...x, ...next } : x)) });
              return (
                <div
                  key={j}
                  role="group"
                  aria-label={`Column ${i + 1}, link ${j + 1}`}
                  className="grid gap-2 rounded-xl bg-white p-3 md:grid-cols-[1fr_1.4fr_auto] md:items-start"
                >
                  <Field label="Label" error={errors[`${key}.label`]}>
                    <Input
                      maxLength={40}
                      value={l.label}
                      aria-invalid={!!errors[`${key}.label`]}
                      onChange={(e) => setLink({ label: e.target.value })}
                    />
                  </Field>
                  <Field label="Link" error={errors[`${key}.href`]} hint={j === 0 ? LINK_HINT : undefined}>
                    <Input
                      maxLength={300}
                      value={l.href}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="/#beans"
                      aria-invalid={!!errors[`${key}.href`]}
                      onChange={(e) => setLink({ href: e.target.value })}
                    />
                  </Field>
                  <div className="flex md:pt-6">
                    <button
                      type="button"
                      className={small}
                      disabled={j === 0}
                      aria-label={`Move link ${j + 1} up`}
                      onClick={() => setColumn(i, { ...col, links: move(col.links, j, -1) })}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className={small}
                      disabled={j === col.links.length - 1}
                      aria-label={`Move link ${j + 1} down`}
                      onClick={() => setColumn(i, { ...col, links: move(col.links, j, 1) })}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className={`${small} text-red-700`}
                      aria-label={`Remove link ${j + 1}`}
                      onClick={() => setColumn(i, { ...col, links: col.links.filter((_, k) => k !== j) })}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
            {col.links.length < MAX_LINKS ? (
              <button
                type="button"
                onClick={() => setColumn(i, { ...col, links: [...col.links, { label: "", href: "" }] })}
                className="min-h-11 rounded-xl border-[1.5px] border-dashed border-[#AEAEB2] text-sm font-semibold"
              >
                + Add link
              </button>
            ) : (
              <p className="text-[13px] text-fog">Up to {MAX_LINKS} links per column.</p>
            )}
          </div>
        ))}
        {f.columns.length < MAX_COLUMNS && (
          <button
            type="button"
            onClick={() => setColumns([...f.columns, { title: "", links: [] }])}
            className="min-h-12 rounded-2xl border-[1.5px] border-dashed border-[#AEAEB2] font-semibold"
          >
            + Add column
          </button>
        )}
      </section>

      <section className={group}>
        <h2 className={heading}>SHOW</h2>
        <Toggle
          label="“Open now” / “Closed now”"
          hint="Read from the opening hours in Shop info, e.g. Mon–Sat · 8:00–19:00. Hidden if the hours can't be read."
          checked={f.showOpenNow}
          onChange={(v) => set("showOpenNow", v)}
        />
        <Toggle label="About column with your pages" checked={f.showPages} onChange={(v) => set("showPages", v)} />
        <Toggle
          label="Follow column with your socials"
          checked={f.showSocials}
          onChange={(v) => set("showSocials", v)}
        />
        <Toggle label="Big LENS logo at the bottom" checked={f.bigWordmark} onChange={(v) => set("bigWordmark", v)} />
        <Field label="Line after © and the shop name" error={errors["footer.note"]}>
          <Input maxLength={120} value={f.note} onChange={(e) => set("note", e.target.value)} />
        </Field>
      </section>

      <SaveBar
        error={status ? !status.ok : false}
        status={status?.text ?? (dirty ? "Unsaved changes" : "Changes go live as soon as you save.")}
      >
        <Button type="submit" disabled={busy || !dirty} size="sm" className="min-h-10 px-5">
          {busy ? "Saving…" : "Save"}
        </Button>
      </SaveBar>
    </form>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-[16px] font-medium">{label}</p>
        {hint && <p className="text-[13px] text-fog">{hint}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
