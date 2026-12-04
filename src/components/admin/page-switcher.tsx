import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError, errorMessage, fieldErrors } from "@/api/errors";
import { useCreatePage } from "@/api/hooks/content";
import type { AdminPage } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { env } from "@/env";
import { HOME_PAGE, pageSlugFromTitle, pageSlugProblem, websitePath } from "@/lib/content/pages";
import { cn } from "@/lib/utils";
import { Sheet } from "./ui";

const pill = "flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap";

/** "Home" plus every custom page, and a "New page" action. The selected page lives in the URL. */
export function PageSwitcher({ current, pages }: { current: string; pages: AdminPage[] }) {
  const [creating, setCreating] = useState(false);
  const tabs = [{ slug: HOME_PAGE, title: "Home" }, ...pages];

  return (
    <>
      <nav aria-label="Pages" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ul className="flex gap-2">
          {tabs.map((p) => {
            const selected = p.slug === current;
            return (
              <li key={p.slug}>
                <Link
                  to={websitePath(p.slug)}
                  aria-current={selected ? "page" : undefined}
                  className={cn(pill, selected ? "bg-graphite text-white" : "bg-white hover:opacity-80")}
                >
                  {p.title}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className={cn(pill, "border-[1.5px] border-dashed border-[#AEAEB2]")}
            >
              + New page
            </button>
          </li>
        </ul>
      </nav>
      {creating && <NewPageSheet onClose={() => setCreating(false)} />}
    </>
  );
}

function NewPageSheet({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const create = useCreatePage();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  // The address follows the title until it is edited by hand.
  const [slugEdited, setSlugEdited] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const host = new URL(env.webUrl).host;

  function submit() {
    const local: Record<string, string> = {};
    const t = title.trim();
    if (!t) local.title = "Give the page a title";
    const slugProblem = pageSlugProblem(slug);
    if (slugProblem) local.slug = slugProblem;
    setErrors(local);
    setError(null);
    if (Object.keys(local).length > 0) return;
    create.mutate(
      { title: t, slug },
      {
        onSuccess: (page) => {
          onClose();
          void navigate(websitePath(page.slug));
        },
        onError: (err) => {
          const fields = fieldErrors(err);
          // 409: the address is taken. The message says so; show it under the address.
          if (Object.keys(fields).length === 0 && err instanceof ApiError && err.status === 409) {
            setErrors({ slug: errorMessage(err) });
            return;
          }
          setErrors(fields);
          if (Object.keys(fields).length === 0) setError(errorMessage(err));
        },
      },
    );
  }

  return (
    <Sheet title="New page" titleId="new-page-title" onClose={onClose} focusCancel={false}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-4 rounded-[18px] bg-white p-4">
          <Field label="Page title" error={errors.title}>
            <Input
              value={title}
              autoFocus
              maxLength={80}
              aria-invalid={!!errors.title}
              placeholder="Our story"
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugEdited) setSlug(pageSlugFromTitle(e.target.value));
              }}
            />
          </Field>
          <Field label="Web address" error={errors.slug} hint={`${host}/${slug || "…"}`}>
            <Input
              value={slug}
              maxLength={40}
              aria-invalid={!!errors.slug}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="story"
              onChange={(e) => {
                const next = e.target.value.toLowerCase().replace(/\s+/g, "-");
                setSlug(next);
                setSlugEdited(next !== "");
              }}
            />
          </Field>
        </div>
        <p className="px-1 text-[13px] text-fog">
          The page starts with a hero section and stays off the website until you publish it.
        </p>
        {error && (
          <p role="alert" className="px-1 text-[13px] text-red-600">
            {error}
          </p>
        )}
        <Button type="submit" variant="dark" disabled={create.isPending}>
          {create.isPending ? "Creating…" : "Create page"}
        </Button>
      </form>
    </Sheet>
  );
}
