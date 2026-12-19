import type { HTMLAttributes } from "react";

import { cn } from "../../lib/utils";

export type BadgeVariant =
  | "default"
  | "cobalt"
  | "cyan"
  | "emerald"
  | "orange"
  | "slate";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "border-slate-200 bg-slate-100 text-slate-700",
  cobalt: "border-blue-200/80 bg-blue-50 text-blue-700",
  cyan: "border-cyan-200/80 bg-cyan-50 text-cyan-700",
  emerald: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
  orange: "border-[#F97316] bg-[#F97316] text-white shadow-[0_8px_18px_-10px_rgba(249,115,22,0.8)]",
  slate: "border-slate-200/80 bg-white/85 text-slate-700 shadow-sm backdrop-blur-md",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
