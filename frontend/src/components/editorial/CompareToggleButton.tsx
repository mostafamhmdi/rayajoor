"use client";

import { useEffect, useState } from "react";
import { Check, Scale } from "lucide-react";

import {
  MAX_COMPARE_ITEMS,
  subscribeCompare,
  toggleCompareSlug,
} from "../../lib/compare";
import { cn } from "../../lib/utils";

export interface CompareToggleButtonProps {
  slug: string;
  productTitle?: string;
  className?: string;
  size?: "sm" | "md";
  showLabel?: boolean;
  onToggle?: (inCompare: boolean) => void;
}

export function CompareToggleButton({
  slug,
  productTitle,
  className,
  size = "md",
  showLabel = true,
  onToggle,
}: CompareToggleButtonProps) {
  const [inCompare, setInCompare] = useState(false);
  const [full, setFull] = useState(false);

  useEffect(() => {
    return subscribeCompare((slugs) => {
      const exists = slugs.includes(slug);
      setInCompare(exists);
      setFull(!exists && slugs.length >= MAX_COMPARE_ITEMS);
    });
  }, [slug]);

  const handleClick = () => {
    const result = toggleCompareSlug(slug);
    setInCompare(result.inCompare);
    setFull(result.full);
    onToggle?.(result.inCompare);
  };

  const heightClass = size === "sm" ? "h-9 px-3 text-[11px]" : "h-11 px-4 text-[12px]";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={inCompare}
      aria-label={
        inCompare
          ? `حذف ${productTitle ?? "محصول"} از مقایسه`
          : `افزودن ${productTitle ?? "محصول"} به مقایسه`
      }
      title={
        full && !inCompare
          ? "حداکثر ۴ محصول قابل مقایسه است"
          : inCompare
            ? "حذف از لیست مقایسه"
            : "افزودن به لیست مقایسه"
      }
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
        heightClass,
        inCompare
          ? "border-blue-500/45 bg-blue-50 text-blue-700 shadow-[0_10px_22px_-16px_rgba(37,99,235,0.65)] hover:border-blue-500/60 hover:bg-blue-100/60"
          : full
            ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
            : "border-slate-200/90 bg-white text-slate-600 hover:border-blue-400/60 hover:bg-blue-50/60 hover:text-blue-700",
        className,
      )}
    >
      {inCompare ? <Check className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
      {showLabel ? (
        <span className="whitespace-nowrap">
          {inCompare ? "در لیست مقایسه" : "افزودن به مقایسه"}
        </span>
      ) : null}
    </button>
  );
}
