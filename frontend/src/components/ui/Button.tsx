import * as React from "react";

import { cn } from "../../lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "accent";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_26px_-14px_rgba(37,99,235,0.7)] hover:brightness-[1.06] hover:shadow-[0_18px_34px_-16px_rgba(37,99,235,0.65)]",
  secondary:
    "border border-slate-200/90 bg-white text-slate-800 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.3)] hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950",
  outline:
    "border border-blue-600/25 bg-white/60 text-blue-700 hover:border-blue-600/45 hover:bg-blue-50/80",
  ghost: "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950",
  accent:
    "bg-[linear-gradient(135deg,#06B6D4_0%,#0891B2_100%)] text-white shadow-[0_12px_26px_-14px_rgba(6,182,212,0.65)] hover:brightness-[1.06]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 gap-1.5 rounded-lg px-3.5 text-xs",
  md: "h-11 gap-2 rounded-xl px-5 text-sm",
  lg: "h-12 gap-2 rounded-xl px-6 text-sm sm:text-[15px]",
  icon: "h-10 w-10 rounded-xl p-0",
};

export interface ButtonVariantOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: ButtonVariantOptions = {}): string {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-bold leading-none transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    ButtonVariantOptions {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ className, variant = "primary", size = "md", type = "button", ...props }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonVariants({ variant, size, className })}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
