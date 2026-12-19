"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, Maximize2, ShieldCheck } from "lucide-react";

import type { ProductImage } from "../../lib/types";
import {
  cn,
  formatPersianNumber,
  resolveMediaUrl,
} from "../../lib/utils";
import { Badge } from "../ui/Badge";

export interface ProductGalleryProps {
  title: string;
  brandName?: string | null;
  images: ProductImage[];
  fallbackImageUrl?: string | null;
  discountPercent?: number;
  className?: string;
}

interface GallerySlide {
  key: string;
  src: string | null;
  alt: string;
}

export function ProductGallery({
  title,
  brandName,
  images,
  fallbackImageUrl,
  discountPercent = 0,
  className,
}: ProductGalleryProps) {
  const slides = useMemo<GallerySlide[]>(() => {
    const seen = new Set<string>();
    const list: GallerySlide[] = [];

    const ordered = [...(images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return (a.display_order ?? 0) - (b.display_order ?? 0);
    });

    for (const image of ordered) {
      const src = resolveMediaUrl(image.url);
      if (!src || seen.has(src)) continue;
      seen.add(src);
      list.push({
        key: `image-${image.id ?? list.length}`,
        src,
        alt: image.alt_text || title,
      });
    }

    const fallbackSrc = resolveMediaUrl(fallbackImageUrl);
    if (fallbackSrc && !seen.has(fallbackSrc)) {
      seen.add(fallbackSrc);
      list.unshift({
        key: "fallback-image",
        src: fallbackSrc,
        alt: title,
      });
    }

    if (list.length === 0) {
      list.push({ key: "placeholder", src: null, alt: title });
    }

    return list;
  }, [images, fallbackImageUrl, title]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedKeys, setFailedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveIndex(0);
    setFailedKeys({});
  }, [slides]);

  const safeIndex = Math.min(activeIndex, Math.max(0, slides.length - 1));
  const activeSlide = slides[safeIndex] ?? slides[0];
  const activeFailed = activeSlide ? Boolean(failedKeys[activeSlide.key]) : true;
  const showActiveImage = Boolean(activeSlide?.src) && !activeFailed;

  return (
    <div className={cn("flex flex-col gap-3.5", className)}>
      {/* Studio pedestal main stage */}
      <div className="group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-[radial-gradient(circle_at_50%_16%,#ffffff_0%,#f8fafc_44%,#e9eef5_100%)] shadow-[0_30px_70px_-48px_rgba(15,23,42,0.5)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid opacity-25 [background-size:20px_20px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-14 bottom-7 h-9 rounded-[100%] bg-slate-900/10 blur-2xl transition-all duration-500 group-hover:bg-blue-600/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-1/2 top-10 h-64 w-64 translate-x-1/2 rounded-full bg-white/80 blur-3xl"
        />

        {/* Badges */}
        <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex items-start justify-between gap-2">
          {brandName ? (
            <Badge
              variant="slate"
              className="max-w-[62%] truncate border-slate-200/80 bg-white/90 px-3 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur-md"
            >
              {brandName}
            </Badge>
          ) : (
            <span />
          )}
          {discountPercent > 0 ? (
            <Badge
              variant="orange"
              className="px-3 py-1.5 text-[11px] font-extrabold tabular-nums"
            >
              {formatPersianNumber(discountPercent)}٪ تخفیف
            </Badge>
          ) : null}
        </div>

        <div className="relative aspect-square w-full sm:aspect-[4/3] lg:aspect-square">
          <AnimatePresence mode="wait" initial={false}>
            {showActiveImage && activeSlide?.src ? (
              <motion.div
                key={activeSlide.key}
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -6 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 flex items-center justify-center p-8 sm:p-10 lg:p-9"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeSlide.src}
                  alt={activeSlide.alt}
                  onError={() =>
                    setFailedKeys((previous) => ({
                      ...previous,
                      [activeSlide.key]: true,
                    }))
                  }
                  className="h-full w-full object-contain drop-shadow-[0_24px_30px_rgba(15,23,42,0.14)] select-none"
                  draggable={false}
                />
              </motion.div>
            ) : (
              <motion.div
                key="gallery-placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-400"
              >
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200/90 bg-white/80 shadow-sm">
                  <Layers className="h-8 w-8 stroke-[1.4]" />
                </span>
                <span className="text-[12px] font-semibold">تصویر محصول ثبت نشده است</span>
              </motion.div>
            )}
          </AnimatePresence>

          <span className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-2.5 py-1 text-[10px] font-bold text-slate-500 shadow-sm backdrop-blur">
            <Maximize2 className="h-3 w-3" />
            نمای استودیویی محصول
          </span>
          <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-1 text-[10px] font-bold text-emerald-700 shadow-sm backdrop-blur">
            <ShieldCheck className="h-3 w-3" />
            اصالت تضمین‌شده
          </span>
        </div>
      </div>

      {/* Thumbnail strip */}
      {slides.length > 1 ? (
        <div
          role="tablist"
          aria-label="تصاویر محصول"
          className="no-scrollbar grid grid-cols-5 gap-2.5 sm:grid-cols-5"
        >
          {slides.map((slide, index) => {
            const active = index === safeIndex;
            const failed = Boolean(failedKeys[slide.key]);
            const thumbSrc = slide.src && !failed ? slide.src : null;
            return (
              <button
                key={slide.key}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${slide.alt} - تصویر ${index + 1}`}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border bg-[radial-gradient(circle_at_50%_20%,#ffffff_0%,#f8fafc_55%,#eef2f7_100%)] p-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
                  active
                    ? "border-blue-500/70 shadow-[0_10px_24px_-16px_rgba(37,99,235,0.7)] ring-2 ring-blue-500/20"
                    : "border-slate-200/80 opacity-75 hover:border-blue-400/50 hover:opacity-100",
                )}
              >
                {thumbSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbSrc}
                    alt={slide.alt}
                    loading="lazy"
                    onError={() =>
                      setFailedKeys((previous) => ({
                        ...previous,
                        [slide.key]: true,
                      }))
                    }
                    className="h-full w-full object-contain"
                    draggable={false}
                  />
                ) : (
                  <Layers className="h-5 w-5 text-slate-300" />
                )}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
