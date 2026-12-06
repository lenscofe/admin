import { useId, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

const NEXT: Record<string, 1 | -1> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * A row of mutually exclusive choices (radio group) styled as an iOS-like segmented control.
 * Like native radio buttons, Tab enters the group once and the arrow keys change the choice.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  hint?: string;
}) {
  const id = useId();
  const current = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const step = NEXT[e.key];
    if (!step) return;
    e.preventDefault();
    const i = (current + step + options.length) % options.length;
    onChange(options[i].value);
    const radios = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    radios?.[i]?.focus();
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-[13px] text-fog">
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-1 rounded-xl bg-mist p-1">
        {options.map((o, i) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={i === current ? 0 : -1}
              onKeyDown={onKeyDown}
              onClick={() => onChange(o.value)}
              className={cn(
                "min-h-9 flex-1 rounded-lg px-3 text-sm whitespace-nowrap transition-colors",
                on
                  ? "bg-white font-semibold text-graphite shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                  : "text-fog hover:text-graphite",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {hint && <span className="text-xs text-fog">{hint}</span>}
    </div>
  );
}
