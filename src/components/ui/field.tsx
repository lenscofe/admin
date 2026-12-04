import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-[13px] text-fog", className)}>
      <span>{label}</span>
      {children}
      {error ? (
        <span role="alert" className="text-[13px] text-red-600">
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs">{hint}</span>
      ) : null}
    </label>
  );
}

const control =
  "w-full rounded-xl border border-silver bg-white text-[17px] text-graphite outline-none transition-colors placeholder:text-fog focus:border-graphite aria-invalid:border-red-500";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "min-h-12 px-3.5", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-24 px-3.5 py-3", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "min-h-12 px-3", className)} {...props} />;
}
