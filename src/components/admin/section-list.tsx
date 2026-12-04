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
import { SECTION_META, sectionLabel } from "@/lib/content/sections";
import { cn } from "@/lib/utils";
import { Switch } from "./switch";
import { SaveBar } from "./ui";

export function SectionList({ sections, pendingChanges }: { sections: DraftSection[]; pendingChanges: number }) {
  const navigate = useNavigate();
  const types = useSectionTypes();
  const add = useAddSection();
  const move = useMoveSection();
  const visibility = useSetSectionVisibility();
  const publish = usePublish();
  const discard = useDiscard();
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
              <Link to={`/website/${s.id}`} className="min-w-0 flex-1 hover:opacity-80">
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
                to={`/website/${s.id}`}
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
                    onSuccess: () => setNotice({ ok: true, text: "Published. Your changes are live." }),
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
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 md:items-center"
          onClick={() => setAdding(false)}
          onKeyDown={(e) => e.key === "Escape" && setAdding(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-title"
            className="max-h-[85dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[22px] bg-mist p-4 pb-[max(2rem,env(safe-area-inset-bottom))] md:rounded-[22px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3.5 flex items-center justify-between">
              <h2 id="add-title" className="text-xl font-bold">
                Add a section
              </h2>
              <button
                type="button"
                autoFocus
                onClick={() => setAdding(false)}
                className="min-h-11 text-[16px] font-medium text-accent-strong"
              >
                Cancel
              </button>
            </div>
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
                        void navigate(`/website/${id}`);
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
          </div>
        </div>
      )}
    </>
  );
}
