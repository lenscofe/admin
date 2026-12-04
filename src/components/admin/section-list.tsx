import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { errorMessage } from "@/api/errors";
import {
  useAddSection,
  useDiscard,
  useMoveSection,
  usePublish,
  useSectionTypes,
  useSetSectionVisibility,
} from "@/api/hooks/content";
import type { DraftSection, SectionType } from "@/api/types";
import { HOME_PAGE, sectionPath } from "@/lib/content/pages";
import { SECTION_META, sectionLabel } from "@/lib/content/sections";
import { cn } from "@/lib/utils";
import { Switch } from "./switch";
import { SaveBar, Sheet } from "./ui";

/** The sections of one page ("home" or a custom page slug), with add, reorder and publish. */
export function SectionList({
  page,
  sections,
  pendingChanges,
}: {
  page: string;
  sections: DraftSection[];
  pendingChanges: number;
}) {
  const navigate = useNavigate();
  const types = useSectionTypes();
  const add = useAddSection(page);
  const move = useMoveSection();
  const visibility = useSetSectionVisibility();
  const publish = usePublish(page);
  const discard = useDiscard(page);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const busy = add.isPending || move.isPending || visibility.isPending || publish.isPending || discard.isPending;
  const onError = (err: unknown) => setNotice({ ok: false, text: errorMessage(err) });

  const templates =
    types.data ??
    (Object.entries(SECTION_META) as [SectionType, { label: string; description: string }][]).map(([type, m]) => ({
      type,
      ...m,
    }));

  return (
    <>
      <ol className="flex flex-col gap-2.5">
        {sections.map((s, i) => {
          const label = sectionLabel(s.type);
          return (
            <li
              key={s.id}
              className={cn("flex items-center gap-3 rounded-[18px] bg-white p-3", !s.visible && "opacity-55")}
            >
              <div className="flex flex-col">
                <button
                  type="button"
                  aria-label={`Move ${label} up`}
                  disabled={busy || i === 0}
                  onClick={() => move.mutate({ id: s.id, direction: "up" }, { onError })}
                  className="flex h-7 w-9 items-center justify-center text-fog disabled:opacity-30"
                >
                  ▲
                </button>
                <button
                  type="button"
                  aria-label={`Move ${label} down`}
                  disabled={busy || i === sections.length - 1}
                  onClick={() => move.mutate({ id: s.id, direction: "down" }, { onError })}
                  className="flex h-7 w-9 items-center justify-center text-fog disabled:opacity-30"
                >
                  ▼
                </button>
              </div>
              <Link to={sectionPath(s.id, page)} className="min-w-0 flex-1 hover:opacity-80">
                <p className="text-xs text-fog">
                  {label}
                  {!s.visible && " · hidden"}
                  {!s.isLive ? " · new" : s.changed ? " · edited" : ""}
                </p>
                <p className="truncate text-[15px] font-semibold">{s.summary || label}</p>
              </Link>
              <Switch
                checked={s.visible}
                label={`Show ${label}`}
                disabled={busy}
                onChange={(visible) => visibility.mutate({ id: s.id, visible }, { onError })}
              />
              <Link
                to={sectionPath(s.id, page)}
                className="flex min-h-10 items-center rounded-full bg-mist px-4 text-sm font-semibold"
              >
                Edit
              </Link>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => setAdding(true)}
        className="min-h-[52px] w-full rounded-2xl border-[1.5px] border-dashed border-[#AEAEB2] text-[16px] font-semibold"
      >
        + Add section
      </button>

      {(pendingChanges > 0 || notice) && (
        <SaveBar
          error={notice ? !notice.ok : false}
          status={
            notice && !notice.ok
              ? notice.text
              : pendingChanges > 0
                ? `${pendingChanges} unpublished change${pendingChanges === 1 ? "" : "s"}`
                : notice?.text
          }
        >
          {pendingChanges > 0 && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm("Discard all unpublished changes?")) return;
                  setNotice(null);
                  discard.mutate(undefined, {
                    onSuccess: () => setNotice({ ok: true, text: "Unpublished changes discarded." }),
                    onError,
                  });
                }}
                className="min-h-10 px-3 text-sm text-ash hover:text-white"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setNotice(null);
                  publish.mutate(undefined, {
                    onSuccess: () =>
                      setNotice({
                        ok: true,
                        text:
                          page === HOME_PAGE ? "Published. Your changes are live." : "Published. The page is updated.",
                      }),
                    onError,
                  });
                }}
                className="min-h-10 rounded-[10px] bg-accent px-5 text-[15px] font-semibold text-ink disabled:opacity-50"
              >
                {publish.isPending ? "Publishing…" : "Publish"}
              </button>
            </>
          )}
        </SaveBar>
      )}

      {adding && (
        <Sheet title="Add a section" titleId="add-title" onClose={() => setAdding(false)}>
          {add.isError && (
            <p role="alert" className="mb-3 text-[13px] text-red-600">
              {errorMessage(add.error)}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            {templates.map((t) => (
              <button
                key={t.type}
                type="button"
                disabled={busy}
                onClick={() =>
                  add.mutate(t.type, {
                    onSuccess: ({ id }) => {
                      setAdding(false);
                      void navigate(sectionPath(id, page));
                    },
                  })
                }
                className="flex min-h-[84px] flex-col justify-end rounded-2xl bg-white p-3 text-left disabled:opacity-60"
              >
                <span className="text-[15px] font-semibold">{t.label}</span>
                <span className="text-xs text-fog">{t.description}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}
