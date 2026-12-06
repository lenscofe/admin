import { useRef } from "react";
import { cn } from "@/lib/utils";

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Crop previews: how the photo is cut in common frames with the chosen focus point. */
const CROPS = [
  { label: "Square", className: "aspect-square w-16" },
  { label: "Portrait", className: "aspect-[4/5] w-14" },
  { label: "Wide", className: "aspect-[16/9] w-24" },
] as const;

/**
 * Click or drag on the photo to choose the part that must always stay visible when the website
 * crops it to fit a frame. Arrow keys move the point (Shift = bigger steps).
 */
export function FocalPoint({
  src,
  x,
  y,
  onChange,
  compact = false,
  label = "Focus point",
}: {
  src: string;
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
  compact?: boolean;
  label?: string;
}) {
  const box = useRef<HTMLDivElement>(null);

  function pick(clientX: number, clientY: number) {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width === 0 || r.height === 0) return;
    onChange(clamp(((clientX - r.left) / r.width) * 100), clamp(((clientY - r.top) / r.height) * 100));
  }

  return (
    <div className={cn("flex flex-wrap items-end gap-4", compact && "gap-3")}>
      <div
        ref={box}
        className="relative inline-block touch-none overflow-hidden rounded-xl bg-mist select-none"
        onPointerDown={(e) => {
          pick(e.clientX, e.clientY);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* dragging is a bonus; the tap above already set the point */
          }
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e.clientX, e.clientY);
        }}
      >
        <img
          src={src}
          alt=""
          draggable={false}
          className={cn("block w-auto max-w-full cursor-crosshair", compact ? "max-h-28" : "max-h-72")}
        />
        <button
          type="button"
          aria-label={`${label}: ${x}% from the left, ${y}% from the top. Use the arrow keys to move it.`}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 2;
            const moves: Record<string, [number, number]> = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
            };
            const m = moves[e.key];
            if (!m) return;
            e.preventDefault();
            onChange(clamp(x + m[0]), clamp(y + m[1]));
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-accent/70 shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_2px_8px_rgba(0,0,0,0.35)] outline-offset-2"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      </div>
      {!compact && (
        <div className="flex items-end gap-2.5" aria-hidden>
          {CROPS.map((c) => (
            <div key={c.label} className="flex flex-col items-center gap-1">
              <div
                className={cn("rounded-lg bg-mist bg-cover", c.className)}
                style={{ backgroundImage: `url("${src}")`, backgroundPosition: `${x}% ${y}%` }}
              />
              <span className="text-[11px] text-fog">{c.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
