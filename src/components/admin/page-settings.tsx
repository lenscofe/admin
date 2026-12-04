import { useState } from "react";
import { useNavigate } from "react-router";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useDeletePage, useSavePage } from "@/api/hooks/content";
import type { AdminPage, PageInput } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { env } from "@/env";
import { HOME_PAGE, PAGE_STATUS_LABEL, pageStatus, websitePath, type PageStatus } from "@/lib/content/pages";
import { LEAVE_FORM_STATE, useUnsavedChangesPrompt } from "@/lib/use-unsaved-changes";
import { cn } from "@/lib/utils";
import { Switch } from "./switch";

const STATUS_CHIP: Record<PageStatus, string> = {
  draft: "bg-[#FFF4D6] text-[#7A5600]",
  live: "bg-[#E6F4EA] text-[#1E6B37]",
  hidden: "bg-mist text-fog",
};

const STATUS_NOTE: Record<PageStatus, string> = {
  draft: "Publish to put this page on the website.",
  live: "Anyone can open this page.",
  hidden: "Hidden pages can't be opened on the website, even when published.",
};

/** Title, address, status and unpublished changes of a custom page. */
export function PageStatusCard({ page, pendingChanges }: { page: AdminPage; pendingChanges: number }) {
  const status = pageStatus(page);
  return (
    <section aria-label="Page status" className="flex flex-col gap-1 rounded-[18px] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-[17px] font-semibold">{page.title}</h2>
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", STATUS_CHIP[status])}>
          {PAGE_STATUS_LABEL[status]}
        </span>
      </div>
      <p className="truncate text-[13px] text-fog">
        {new URL(env.webUrl).host}/{page.slug}
      </p>
      <p className="text-[13px] text-fog">
        {STATUS_NOTE[status]}{" "}
        {pendingChanges > 0
          ? `${pendingChanges} unpublished change${pendingChanges === 1 ? "" : "s"}.`
          : status !== "draft"
            ? "All changes are published."
            : ""}
      </p>
    </section>
  );
}

const toInput = (p: AdminPage): PageInput => ({
  title: p.title,
  description: p.description,
  showInNav: p.showInNav,
  navLabel: p.navLabel,
  visible: p.visible,
  sortOrder: p.sortOrder,
});

/** Page title, search description and menu settings. Saved straight to the website (no publish step). */
export function PageSettingsForm({ page }: { page: AdminPage }) {
  const save = useSavePage();
  const [baseline, setBaseline] = useState(() => toInput(page));
  const [v, setV] = useState(baseline);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = JSON.stringify(v) !== JSON.stringify(baseline);
  useUnsavedChangesPrompt(dirty);

  const set = <K extends keyof PageInput>(k: K, val: PageInput[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setStatus(null);
  };

  function submit() {
    setErrors({});
    setStatus(null);
    const input = { ...v, title: v.title.trim(), description: v.description.trim(), navLabel: v.navLabel.trim() };
    save.mutate(
      { slug: page.slug, input },
      {
        onSuccess: (saved) => {
          const next = toInput(saved);
          setBaseline(next);
          setV(next);
          setStatus({ ok: true, text: "Saved. The website is updated." });
        },
        onError: (err) => {
          setErrors(fieldErrors(err));
          setStatus({ ok: false, text: errorMessage(err) });
        },
      },
    );
  }

  return (
    <form
      noValidate
      aria-labelledby="page-settings-title"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-4 rounded-[18px] bg-white p-5"
    >
      <h2 id="page-settings-title" className="text-[17px] font-semibold">
        Page settings
      </h2>
      <Field label="Page title" error={errors.title}>
        <Input
          value={v.title}
          maxLength={80}
          aria-invalid={!!errors.title}
          onChange={(e) => set("title", e.target.value)}
          required
        />
      </Field>
      <Field label="Search description" hint="Shown by Google and in link previews" error={errors.description}>
        <Textarea
          value={v.description}
          maxLength={200}
          rows={2}
          aria-invalid={!!errors.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[16px] font-medium">Show in the website menu</p>
          <p className="text-[13px] text-fog">Also adds a link in the footer.</p>
        </div>
        <Switch checked={v.showInNav} onChange={(next) => set("showInNav", next)} label="Show in the website menu" />
      </div>
      {v.showInNav && (
        <Field label="Menu label" hint="Leave empty to use the page title" error={errors.navLabel}>
          <Input
            value={v.navLabel}
            maxLength={30}
            placeholder={v.title}
            aria-invalid={!!errors.navLabel}
            onChange={(e) => set("navLabel", e.target.value)}
          />
        </Field>
      )}
      <Field label="Menu order" hint="Lower numbers show first" error={errors.sortOrder}>
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={999}
          value={v.sortOrder}
          onChange={(e) => set("sortOrder", Math.min(999, Math.max(0, Math.trunc(Number(e.target.value) || 0))))}
          className="md:max-w-[200px]"
        />
      </Field>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[16px] font-medium">Show on website</p>
          <p className="text-[13px] text-fog">Turn off to hide the page without deleting it.</p>
        </div>
        <Switch checked={v.visible} onChange={(next) => set("visible", next)} label="Show page on website" />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-mist pt-4">
        <span role="status" className={cn("min-w-0 flex-1 text-sm text-fog", status && !status.ok && "text-red-600")}>
          {status?.text ?? (dirty ? "Unsaved changes" : "Changes here go live when you save.")}
        </span>
        <Button type="submit" variant="dark" size="sm" className="min-h-10 px-5" disabled={save.isPending || !dirty}>
          {save.isPending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}

export function DeletePageButton({ page }: { page: AdminPage }) {
  const navigate = useNavigate();
  const remove = useDeletePage();
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={remove.isPending}
        onClick={() => {
          if (!window.confirm(`Delete "${page.title}"? The page and its sections are removed from the website now.`))
            return;
          remove.mutate(page.slug, {
            onSuccess: () => void navigate(websitePath(HOME_PAGE), { replace: true, state: LEAVE_FORM_STATE }),
          });
        }}
        className="min-h-12 w-full rounded-[14px] bg-white text-[16px] font-medium text-red-700 disabled:opacity-50"
      >
        {remove.isPending ? "Deleting…" : "Delete page"}
      </button>
      {remove.isError && (
        <p role="alert" className="px-1 text-[13px] text-red-600">
          {errorMessage(remove.error)}
        </p>
      )}
    </div>
  );
}
