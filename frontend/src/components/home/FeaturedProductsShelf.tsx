"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Layers } from "lucide-react";

import type { Category, ProductCard as ProductCardType } from "../../lib/types";
import { cn } from "../../lib/utils";
import { ProductCard } from "../catalog/ProductCard";
import { buttonVariants } from "../ui/Button";

export interface FeaturedProductsShelfProps {
  products: ProductCardType[];
  categories: Category[];
}

interface ShelfTab {
  slug: string;
  label: string;
}

export function FeaturedProductsShelf({ products, categories }: FeaturedProductsShelfProps) {
  const reduceMotion = useReducedMotion();
  const [activeSlug, setActiveSlug] = useState("all");

  const tabs = useMemo<ShelfTab[]>(() => {
    let categoryTabs: ShelfTab[];
    if (categories.length > 0) {
      categoryTabs = categories.map((category) => ({
        slug: category.slug,
        label: category.name,
      }));
    } else {
      const unique = new Map<string, string>();
      for (const product of products) {
        if (product.category_slug) {
          unique.set(product.category_slug, product.category_name || product.category_slug);
        }
      }
      categoryTabs = Array.from(unique.entries()).map(([slug, label]) => ({ slug, label }));
    }
    return [{ slug: "all", label: "همه محصولات" }, ...categoryTabs];
  }, [categories, products]);

  const filtered = useMemo(() => {
    if (activeSlug === "all") return products;
    return products.filter((product) => product.category_slug === activeSlug);
  }, [activeSlug, products]);

  const visible = filtered.slice(0, 8);

  return (
    <section
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      aria-labelledby="homepage-shelf-title"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2
            id="homepage-shelf-title"
            className="text-[22px] font-black tracking-tight text-slate-950 sm:text-[26px]"
          >
            پیشنهادهای منتخب فروشگاه
          </h2>
          <p className="mt-2 max-w-xl text-[12.5px] leading-7 text-slate-500">
            گزینش‌شده بر اساس موجودی لحظه‌ای، ارزش خرید و کاربرد واقعی؛ با قیمت شفاف تومانی.
          </p>
        </div>

        {/* Animated category pills */}
        <div
          role="tablist"
          aria-label="فیلتر دسته‌بندی محصولات"
          className="no-scrollbar -mx-1 flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-slate-200/80 bg-white/80 p-1.5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)] backdrop-blur sm:mx-0 sm:w-fit"
        >
          {tabs.map((tab) => {
            const active = activeSlug === tab.slug;
            return (
              <button
                key={tab.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSlug(tab.slug)}
                className={cn(
                  "relative shrink-0 rounded-full px-4 py-2 text-[12px] font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-1",
                  active ? "text-white" : "text-slate-600 hover:text-slate-950",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="activeShelfTab"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] shadow-[0_8px_20px_-10px_rgba(37,99,235,0.8)]"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length > 0 ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSlug}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
            <Layers className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-bold text-slate-800">
            محصولی برای نمایش در این بخش وجود ندارد
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-[11.5px] leading-6 text-slate-500">
            پس از ثبت محصولات در انبار رایا جور، پیشنهادهای منتخب به‌صورت زنده در این قفسه نمایش داده می‌شوند.
          </p>
        </div>
      )}

      <div className="mt-9 flex justify-center">
        <Link
          href="/products"
          className={buttonVariants({
            variant: "secondary",
            size: "lg",
            className: "rounded-2xl px-6",
          })}
        >
          مشاهده تمام محصولات فروشگاه
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
