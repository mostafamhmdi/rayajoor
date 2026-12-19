"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Layers, Plus, Scale, Trash2, X } from "lucide-react";

import { getCompareProducts } from "../../lib/api";
import {
  MAX_COMPARE_ITEMS,
  clearCompareSlugs,
  removeCompareSlug,
  subscribeCompare,
} from "../../lib/compare";
import type { CompareProduct } from "../../lib/types";
import {
  formatPersianNumber,
  formatToman,
  resolveMediaUrl,
} from "../../lib/utils";

const CACHE_KEY = "rayajoor_compare_meta_v1";
const productCache = new Map<string, CompareProduct>();

function loadCachedProducts(): Record<string, CompareProduct> {
  const result: Record<string, CompareProduct> = {};
  if (typeof window === "undefined") return result;

  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (
          item &&
          typeof item === "object" &&
          typeof (item as { slug?: unknown }).slug === "string"
        ) {
          const product = item as CompareProduct;
          result[product.slug] = product;
          productCache.set(product.slug, product);
        }
      }
    }
  } catch {
    // Ignore session storage failures.
  }

  for (const [slug, product] of productCache.entries()) {
    result[slug] = product;
  }
  return result;
}

function saveCachedProducts(products: CompareProduct[]) {
  if (typeof window === "undefined") return;
  for (const product of products) productCache.set(product.slug, product);
  try {
    const recent = Array.from(productCache.values()).slice(-16);
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(recent));
  } catch {
    // Cache is best-effort only.
  }
}

export function CompareDock() {
  const pathname = usePathname();
  const [slugs, setSlugs] = useState<string[]>([]);
  const [productsBySlug, setProductsBySlug] = useState<Record<string, CompareProduct>>({});

  useEffect(() => {
    setProductsBySlug(loadCachedProducts());
    return subscribeCompare((nextSlugs) => setSlugs(nextSlugs));
  }, []);

  useEffect(() => {
    if (slugs.length === 0) return;
    const cached = loadCachedProducts();
    setProductsBySlug((previous) => ({ ...previous, ...cached }));

    if (slugs.every((slug) => Boolean(cached[slug]))) return;

    let cancelled = false;
    getCompareProducts(slugs)
      .then((response) => {
        if (cancelled) return;
        saveCachedProducts(response.products);
        setProductsBySlug((previous) => {
          const next = { ...previous };
          for (const product of response.products) next[product.slug] = product;
          return next;
        });
      })
      .catch(() => {
        // Dock remains usable with placeholders if the lightweight lookup fails.
      });

    return () => {
      cancelled = true;
    };
  }, [slugs]);

  const hiddenOnComparePage =
    pathname === "/compare" || (pathname?.startsWith("/compare/") ?? false);
  const visible = slugs.length >= 1 && !hiddenOnComparePage;
  const emptySlots = Math.max(0, MAX_COMPARE_ITEMS - slugs.length);
  const compareHref = `/compare?slugs=${encodeURIComponent(slugs.join(","))}`;
  const compareLabel =
    slugs.length === 1
      ? "مشاهده صفحه مقایسه"
      : `مقایسه کن (${formatPersianNumber(slugs.length)})`;
  const firstProduct = slugs[0] ? productsBySlug[slugs[0]] : undefined;
  const subtotalLabel =
    firstProduct && typeof firstProduct.price_toman === "number"
      ? formatToman(
          slugs.reduce(
            (sum, slug) => sum + (productsBySlug[slug]?.price_toman ?? 0),
            0,
          ),
        )
      : null;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="compare-dock"
          initial={{ opacity: 0, y: 72, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 72, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
          className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3 sm:bottom-5"
        >
          <div
            dir="rtl"
            role="region"
            aria-label="نوار مقایسه محصولات"
            className="pointer-events-auto flex w-full max-w-5xl flex-col gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-3 text-white shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:gap-4 sm:p-3.5"
          >
            {/* Selected chips */}
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <span className="inline-flex shrink-0 items-center gap-2 px-1 text-[11px] font-extrabold text-cyan-100">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-cyan-300">
                  <Scale className="h-4 w-4" />
                </span>
                <span className="flex flex-col leading-4">
                  <span>سبد مقایسه</span>
                  <span className="text-[9.5px] font-semibold text-slate-400 tabular-nums">
                    {formatPersianNumber(slugs.length)} از {formatPersianNumber(MAX_COMPARE_ITEMS)} محصول
                  </span>
                </span>
              </span>

              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                {slugs.map((slug) => {
                  const product = productsBySlug[slug];
                  const imageSrc = resolveMediaUrl(product?.primary_image_url);
                  return (
                    <div
                      key={slug}
                      className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/80 py-1 pl-1 pr-2 transition-colors hover:border-slate-600"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1">
                        {imageSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageSrc}
                            alt={product?.title ?? "محصول"}
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Layers className="h-4 w-4 text-slate-300" />
                        )}
                      </span>
                      <span className="max-w-[126px] truncate text-[11px] font-bold text-slate-100">
                        {product?.title ?? "در حال بارگذاری…"}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCompareSlug(slug)}
                        aria-label={`حذف ${product?.title ?? slug} از مقایسه`}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}

                {Array.from({ length: emptySlots }).map((_, index) => (
                  <span
                    key={`empty-slot-${index}`}
                    aria-hidden="true"
                    className="hidden h-11 w-11 items-center justify-center rounded-xl border border-dashed border-slate-700/90 bg-slate-900/50 text-slate-600 sm:inline-flex"
                  >
                    <Plus className="h-4 w-4" />
                  </span>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-800 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
              {subtotalLabel ? (
                <span className="hidden text-[10px] font-semibold text-slate-400 tabular-nums xl:inline">
                  جمع انتخاب‌ها: {subtotalLabel}
                </span>
              ) : null}

              <button
                type="button"
                onClick={() => clearCompareSlugs()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 text-[11px] font-bold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                پاک کردن
              </button>

              <Link
                href={compareHref}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-4 text-[12px] font-extrabold text-white shadow-[0_12px_26px_-14px_rgba(37,99,235,0.9)] transition-all duration-200 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/70"
              >
                {compareLabel}
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
