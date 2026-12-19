import Image from "next/image";

import { BRAND_CONFIG } from "../../config/brand";
import { cn } from "../../lib/utils";

export interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  subtitle?: string;
  className?: string;
  priority?: boolean;
}

const DEFAULT_SUBTITLE = "فروشگاه تخصصی سخت‌افزار";

const SIZE_MAP = {
  sm: {
    badge: "h-8 w-8 rounded-lg p-1",
    text: "text-[15px]",
    subtitle: null,
    gap: "gap-2",
    imageSizes: "40px",
  },
  md: {
    badge: "h-10 w-10 rounded-xl p-1.5",
    text: "text-lg",
    subtitle: "mt-1 hidden text-[11px] sm:block",
    gap: "gap-2.5",
    imageSizes: "56px",
  },
  lg: {
    badge: "h-12 w-12 rounded-2xl p-2",
    text: "text-xl sm:text-2xl",
    subtitle: "mt-1.5 text-[11px]",
    gap: "gap-3",
    imageSizes: "64px",
  },
} as const;

export function BrandLogo({
  size = "md",
  showText = true,
  subtitle = DEFAULT_SUBTITLE,
  className,
  priority = false,
}: BrandLogoProps) {
  const dimensions = SIZE_MAP[size];
  const { logo } = BRAND_CONFIG;
  const resolvedSubtitle = (subtitle ?? "").trim();

  return (
    <span className={cn("inline-flex select-none items-center", dimensions.gap, className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden bg-white ring-1 ring-slate-200/90 shadow-sm",
          dimensions.badge,
        )}
      >
        <span className="relative block h-full w-full">
          <Image
            src={logo.src}
            alt={logo.alt}
            fill
            priority={priority}
            sizes={dimensions.imageSizes}
            className={cn("object-contain", logo.blendOnLight && "mix-blend-multiply")}
          />
        </span>
      </span>

      {showText ? (
        <span className="flex min-w-0 flex-col">
          <span
            className={cn(
              "whitespace-nowrap font-extrabold leading-none tracking-tight text-slate-900",
              dimensions.text,
            )}
          >
            {BRAND_CONFIG.nameFa}
          </span>
          {dimensions.subtitle && resolvedSubtitle ? (
            <span
              className={cn(
                "whitespace-nowrap font-medium text-slate-500",
                dimensions.subtitle,
              )}
            >
              {resolvedSubtitle}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
