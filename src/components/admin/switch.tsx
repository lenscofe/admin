import { cn } from "@/lib/utils";

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-8 w-[52px] shrink-0 rounded-full transition-colors disabled:opacity-50",
        checked ? "bg-[#34A853]" : "bg-silver",
      )}
    >
      <span
        className={cn(
          "absolute top-[3px] size-[26px] rounded-full bg-white shadow transition-[left]",
          checked ? "left-[23px]" : "left-[3px]",
        )}
      />
    </button>
  );
}
