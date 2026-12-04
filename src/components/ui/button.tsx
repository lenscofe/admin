import type { ComponentProps } from "react";
import { Link, type LinkProps } from "react-router";
import { cn } from "@/lib/utils";

type Variant = "accent" | "outline" | "light" | "dark" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 select-none";

const variants: Record<Variant, string> = {
  accent: "bg-accent text-ink hover:bg-accent-hover",
  outline: "border border-accent text-accent hover:bg-accent/10",
  light: "bg-mist text-ink hover:bg-white",
  dark: "bg-graphite text-mist hover:bg-charcoal",
  ghost: "text-current hover:bg-current/10",
  danger: "bg-white text-red-700 hover:bg-red-50",
};

const sizes: Record<Size, string> = {
  sm: "min-h-9 px-4 text-sm",
  md: "min-h-11 px-6 text-[17px]",
  lg: "min-h-14 px-8 text-[17px]",
};

function buttonClasses(variant: Variant = "accent", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "accent",
  size = "md",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "accent",
  size = "md",
  className,
  ...props
}: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClasses(variant, size, className)} {...props} />;
}
