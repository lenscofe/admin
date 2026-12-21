import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { env } from "@/env";
import { cn } from "@/lib/utils";

const WEB_ORIGIN = new URL(env.webUrl).origin;
const SCREENS = {
  phone: { label: "Phone", w: 390, h: 780 },
  computer: { label: "Computer", w: 1280, h: 800 },
} as const;
type Screen = keyof typeof SCREENS;
/** A coffee's bag has one size. */
const BAG = { w: 900, h: 760 };

/** What is being edited: a section of a page, or a coffee (shown as its bag). */
export type PreviewDraft =
  { section: { id: string; type: string; content: Record<string, unknown> } } | { coffee: Record<string, unknown> };
/** The field being edited, with its words now. */
export type PreviewField = { key: string; value: string } | null;

/** The live preview beside a form (a button shows or hides it on small screens). */
export function PreviewPane(props: { draft: PreviewDraft; field: PreviewField }) {
  // On phones the preview starts closed: it is a whole website to load.
  const [shown, setShown] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  return (
    <div className="z-20 flex flex-col gap-2 max-xl:sticky max-xl:top-2 xl:sticky xl:top-8 xl:order-2">
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setShown((v) => !v)}
        className="min-h-11 rounded-[14px] bg-graphite text-[15px] font-medium text-white xl:hidden"
      >
        {shown ? "Hide preview" : "Show live preview"}
      </button>
      {shown && <LivePreview {...props} />}
    </div>
  );
}

/**
 * The draft as the website draws it, updated on every keystroke. It is the website's own /preview
 * page in a frame: the draft is posted to it, nothing is saved or published. The page goes to the
 * field being edited and outlines its words (or turns the bag to the side they are on).
 */
function LivePreview({ draft, field }: { draft: PreviewDraft; field: PreviewField }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<Screen>("computer");
  /** The room the preview has: beside the form, or stuck over it on narrower screens (then it must
   * leave the form most of the screen). */
  const [room, setRoom] = useState({ w: 0, h: 0 });
  /** Times the page has said it is ready (again after it reloads); 0 = not yet. */
  const [ready, setReady] = useState(0);
  const [late, setLate] = useState(false);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== WEB_ORIGIN || e.source !== frame.current?.contentWindow) return;
      if ((e.data as { type?: unknown } | null)?.type === "lens-preview-ready") setReady((n) => n + 1);
    };
    window.addEventListener("message", onMessage);
    const timer = window.setTimeout(() => setLate(true), 15_000);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, []);

  const message = JSON.stringify({ type: "lens-preview", ...draft, field });
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage(JSON.parse(message), WEB_ORIGIN);
  }, [ready, message]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const beside = window.matchMedia("(min-width: 1280px)");
    const measure = () =>
      setRoom({ w: el.clientWidth, h: beside.matches ? window.innerHeight - 170 : window.innerHeight * 0.36 });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const bag = "coffee" in draft;
  const { w, h } = bag ? BAG : SCREENS[screen];
  // The website at its real size, scaled down to fit (a phone is never drawn larger than one).
  const scale = Math.min(1, room.w / w, room.h / h, !bag && screen === "phone" ? 0.8 : 1);

  return (
    <section aria-label="Live preview" className="overflow-hidden rounded-[18px] bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <p className="text-[13px] font-semibold">Live preview</p>
        {!bag && (
          <div role="group" aria-label="Screen" className="flex rounded-full bg-mist p-0.5">
            {(Object.keys(SCREENS) as Screen[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={screen === s}
                onClick={() => setScreen(s)}
                className={cn(
                  "min-h-8 rounded-full px-3 text-[13px] font-medium",
                  screen === s ? "bg-graphite text-white" : "text-fog",
                )}
              >
                {SCREENS[s].label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div ref={box} className="relative overflow-hidden bg-ink" style={{ height: h * scale }}>
        <iframe
          ref={frame}
          src={`${env.webUrl}/preview`}
          title={bag ? "The bag on the website" : "The section on the website"}
          // It may run and draw, but not submit forms, open windows or leave this page.
          sandbox="allow-scripts allow-same-origin"
          className="absolute top-0 left-1/2 origin-top border-0"
          style={{ width: w, height: h, transform: `translateX(-50%) scale(${scale})` }}
        />
        {!ready && (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center bg-ink px-6 text-center text-sm text-ash"
          >
            {late ? "The preview isn’t answering. Is the website up to date and online?" : "Opening the website…"}
          </p>
        )}
      </div>
      <p className="px-4 py-2.5 text-[13px] text-fog">
        Shows your changes as you type. Visitors see them only after you save{bag ? "" : " and publish"}.
      </p>
    </section>
  );
}
