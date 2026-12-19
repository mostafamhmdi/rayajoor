"use client";

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
  ArrowLeft,
  ArrowLeftRight,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import type { ProductCard } from "../../lib/types";
import {
  formatPersianNumber,
  formatSpecChip,
  formatToman,
  resolveMediaUrl,
} from "../../lib/utils";
import { Badge } from "../ui/Badge";

export interface HeroBentoProps {
  spotlightProduct: ProductCard | null;
  showcaseProducts?: ProductCard[];
}

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.04 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  },
};

function pickShowcaseProducts(
  products: ProductCard[] | undefined,
  spotlight: ProductCard | null,
): ProductCard[] {
  const source = products && products.length > 0 ? products : spotlight ? [spotlight] : [];
  const seen = new Set<number>();
  const unique = source.filter((product) => {
    if (seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });
  const inStock = unique.filter((product) => product.has_stock);
  const rest = unique.filter((product) => !product.has_stock);
  return [...inStock, ...rest].slice(0, 3);
}

export function HeroBento({ spotlightProduct, showcaseProducts }: HeroBentoProps) {
  const reduceMotion = useReducedMotion();
  const imageSrc = spotlightProduct
    ? resolveMediaUrl(spotlightProduct.primary_image_url)
    : null;
  const showcase = pickShowcaseProducts(showcaseProducts, spotlightProduct);

  const spotlightSpecs = (spotlightProduct?.key_specs ?? [])
    .map((spec) => formatSpecChip(spec))
    .filter((spec): spec is string => Boolean(spec))
    .slice(0, 3);

  return (
    <motion.section
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-9 lg:px-8 lg:pt-12"
      aria-labelledby="storefront-hero-title"
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Flagship Midnight Cobalt-Slate Hero */}
        <motion.div
          variants={itemVariants}
          className="relative flex flex-col overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-slate-950 via-[#0F1E3D] to-[#172554] p-7 text-white shadow-[0_38px_90px_-42px_rgba(15,23,42,0.8)] sm:p-9 lg:col-span-8 lg:p-10"
        >
          {/* Ambient cobalt-cyan light leaks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(85%_75%_at_12%_0%,rgba(6,182,212,0.24)_0%,rgba(37,99,235,0.16)_42%,rgba(15,23,42,0)_78%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-blue-600/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-1/3 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl"
          />
          {/* Fine architectural grid lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "linear-gradient(to left, rgba(255,255,255,0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.55) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
              WebkitMaskImage:
                "radial-gradient(ellipse 85% 85% at 62% 28%, #000 18%, transparent 82%)",
              maskImage: "radial-gradient(ellipse 85% 85% at 62% 28%, #000 18%, transparent 82%)",
            }}
          />

          <div className="relative grid flex-1 items-center gap-9 lg:grid-cols-12 lg:gap-7">
            {/* Right column in RTL: storefront message + CTAs */}
            <div className="flex h-full flex-col lg:col-span-7">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-[11px] font-bold text-cyan-100 backdrop-blur-md sm:text-[11.5px]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
                </span>
                فروشگاه تخصصی سخت‌افزار و لوازم دیجیتال
              </span>

              <h1
                id="storefront-hero-title"
                className="mt-6 max-w-xl text-balance text-[2.05rem] font-black leading-[1.36] tracking-[-0.025em] text-white sm:text-[2.75rem] lg:text-[3.1rem] lg:leading-[1.3]"
              >
                قطعات دقیق،
                <br />
                برای سیستمِ{" "}
                <span className="bg-gradient-to-l from-cyan-300 via-sky-300 to-blue-300 bg-clip-text text-transparent">
                  بی‌نقص
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-[13.5px] leading-8 text-slate-300/90 sm:text-[14.5px]">
                مانیتور، حافظه، رم و قطعات کامپیوتر را با قیمت شفاف تومانی، اصالت تضمین‌شده و
                مشاوره تخصصی از رایا جور انتخاب کنید؛ دقیق، سریع و بدون ابهام.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/products"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  ورود به فروشگاه قطعات
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <Link
                  href="/advisor"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-6 text-sm font-bold text-cyan-50 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  <Sparkles className="h-4 w-4 text-cyan-300" />
                  مشاور هوشمند خرید
                </Link>
              </div>

              {/* Trust micro-strip */}
              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-white/10 pt-6 text-[11px] font-semibold text-slate-300 sm:text-[11.5px]">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07] text-sky-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                  اصالت و گارانتی
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07] text-cyan-300">
                    <Truck className="h-3.5 w-3.5" />
                  </span>
                  ارسال مطمئن
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07] text-emerald-300">
                    <Scale className="h-3.5 w-3.5" />
                  </span>
                  مقایسه دقیق
                </span>
              </div>
            </div>

            {/* Left column in RTL: live hardware showcase cluster */}
            <div className="lg:col-span-5">
              <div className="rounded-[22px] border border-white/10 bg-white/[0.05] p-3.5 backdrop-blur-xl sm:p-4">
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <span className="inline-flex items-center gap-2 text-[10.5px] font-extrabold text-cyan-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.15)]" />
                    نمایش زنده انبار
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                    {formatPersianNumber(showcase.length)} قطعه فعال
                  </span>
                </div>

                {showcase.length > 0 ? (
                  <div className="space-y-2.5">
                    {showcase.map((product) => {
                      const productImage = resolveMediaUrl(product.primary_image_url);
                      return (
                        <Link
                          key={product.id}
                          href={`/products/${product.slug}`}
                          className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.07] p-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-white/[0.12]"
                        >
                          <span className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.8)] sm:h-[76px] sm:w-[76px]">
                            {productImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={productImage}
                                alt={product.title}
                                loading="lazy"
                                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <Layers className="h-6 w-6 text-slate-300" />
                            )}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-[10px] font-bold text-cyan-300/90">
                                {product.category_name || product.brand_name || "رایا جور"}
                              </span>
                              {product.has_stock ? (
                                <span className="shrink-0 text-[9.5px] font-bold text-emerald-300">
                                  موجود
                                </span>
                              ) : (
                                <span className="shrink-0 text-[9.5px] font-bold text-slate-400">
                                  ناموجود
                                </span>
                              )}
                            </span>
                            <span className="mt-1 block truncate text-[12px] font-bold leading-6 text-white transition-colors group-hover:text-cyan-100">
                              {product.title}
                            </span>
                            <span className="mt-1.5 flex items-center justify-between gap-2">
                              <span className="truncate text-[12px] font-extrabold text-white tabular-nums">
                                {product.min_price_toman > 0
                                  ? formatToman(product.min_price_toman)
                                  : "استعلام قیمت"}
                              </span>
                              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-white transition-transform duration-200 group-hover:-translate-x-0.5">
                                <ArrowLeft className="h-3 w-3" />
                              </span>
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center">
                    <Layers className="h-7 w-7 text-slate-400" />
                    <p className="mt-2.5 text-[11.5px] leading-6 text-slate-300">
                      محصولات زنده انبار پس از بارگذاری داده‌ها اینجا نمایش داده می‌شوند.
                    </p>
                  </div>
                )}

                <Link
                  href="/products"
                  className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[11px] font-bold text-cyan-100 transition-colors hover:bg-white/[0.1]"
                >
                  <span>مشاهده همه محصولات و قیمت‌های لحظه‌ای</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Side bento stack */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col gap-5 lg:col-span-4 lg:gap-6"
        >
          {/* Live flagship spotlight */}
          <div className="relative flex flex-1 flex-col overflow-hidden rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.35)] sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-12 -top-16 h-40 w-40 rounded-full bg-blue-100/60 blur-2xl"
            />

            <div className="relative flex items-center justify-between gap-2">
              <Badge
                variant="default"
                className="border-orange-200/80 bg-orange-50/80 text-orange-700"
              >
                <Sparkles className="h-3 w-3" />
                پیشنهاد ویژه
              </Badge>
              {spotlightProduct?.has_stock ? (
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  موجود در انبار
                </span>
              ) : null}
            </div>

            {spotlightProduct ? (
              <div className="relative mt-4 flex flex-1 flex-col">
                <Link
                  href={`/products/${spotlightProduct.slug}`}
                  aria-label={spotlightProduct.title}
                  className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200/70 bg-[radial-gradient(circle_at_50%_20%,#ffffff_0%,#f8fafc_48%,#eef2f7_100%)]"
                >
                  <span className="pointer-events-none absolute inset-0 bg-dot-grid opacity-20 [background-size:16px_16px]" />
                  {imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageSrc}
                      alt={spotlightProduct.title}
                      loading="lazy"
                      className="relative h-full w-full object-contain p-4 transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                    />
                  ) : (
                    <span className="relative flex h-full w-full items-center justify-center text-slate-300">
                      <Layers className="h-8 w-8 stroke-[1.4]" />
                    </span>
                  )}
                </Link>

                <div className="mt-4 flex items-center justify-between gap-2 text-[10.5px] font-bold">
                  <span className="text-blue-700">
                    {spotlightProduct.brand_name || "رایا جور"}
                  </span>
                  <span className="text-slate-400">{spotlightProduct.category_name}</span>
                </div>

                <Link
                  href={`/products/${spotlightProduct.slug}`}
                  className="mt-1.5 line-clamp-2 text-[15px] font-extrabold leading-7 text-slate-950 transition-colors hover:text-blue-700"
                >
                  {spotlightProduct.title}
                </Link>

                {spotlightSpecs.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {spotlightSpecs.map((spec, index) => (
                      <span
                        key={`${spec}-${index}`}
                        className="inline-flex items-center rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-[10.5px] font-semibold text-slate-600 tabular-nums"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                  <div className="min-w-0">
                    <span className="block text-[10.5px] font-medium text-slate-400">
                      قیمت لحظه‌ای
                    </span>
                    <span className="mt-0.5 block truncate text-[17px] font-black tracking-tight text-slate-950 tabular-nums">
                      {spotlightProduct.min_price_toman > 0
                        ? formatToman(spotlightProduct.min_price_toman)
                        : "استعلام قیمت"}
                    </span>
                  </div>
                  <Link
                    href={`/products/${spotlightProduct.slug}`}
                    aria-label={`مشاهده ${spotlightProduct.title}`}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_10px_22px_-12px_rgba(37,99,235,0.75)] transition-all duration-200 hover:brightness-110"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="relative flex flex-1 flex-col items-center justify-center py-8 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
                  <Layers className="h-5 w-5" />
                </span>
                <p className="mt-3 max-w-[210px] text-[12px] leading-6 text-slate-500">
                  محصولات ویژه فروشگاه پس از بارگذاری داده‌ها اینجا نمایش داده می‌شوند.
                </p>
                <Link
                  href="/products"
                  className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-bold text-blue-700 hover:text-blue-800"
                >
                  مشاهده محصولات
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Dual smart-tool quick tiles */}
          <div className="grid grid-cols-2 gap-4 lg:gap-5">
            <Link
              href="/compare"
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_16px_40px_-32px_rgba(15,23,42,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-[0_18px_40px_-15px_rgba(37,99,235,0.18)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(37,99,235,0.1),transparent_62%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200/70 bg-blue-50 text-blue-600 transition-transform duration-300 group-hover:scale-105">
                <ArrowLeftRight className="h-[18px] w-[18px]" />
              </span>
              <h3 className="relative mt-4 text-[13px] font-extrabold leading-6 text-slate-900">
                مقایسه دو به دو قطعات
              </h3>
              <p className="relative mt-1.5 text-[11px] leading-6 text-slate-500">
                تفاوت مشخصات و قیمت را شفاف ببینید.
              </p>
              <span className="relative mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                شروع مقایسه
                <ArrowLeft className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" />
              </span>
            </Link>

            <Link
              href="/best"
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_16px_40px_-32px_rgba(15,23,42,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-[0_18px_40px_-15px_rgba(6,182,212,0.18)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(6,182,212,0.12),transparent_62%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-200/70 bg-cyan-50 text-cyan-600 transition-transform duration-300 group-hover:scale-105">
                <Sparkles className="h-[18px] w-[18px]" />
              </span>
              <h3 className="relative mt-4 text-[13px] font-extrabold leading-6 text-slate-900">
                راهنمای بهترین انتخاب‌ها
              </h3>
              <p className="relative mt-1.5 text-[11px] leading-6 text-slate-500">
                بهترین‌ها بر اساس نیاز و بودجه شما.
              </p>
              <span className="relative mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-cyan-700">
                مشاهده راهنما
                <ArrowLeft className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" />
              </span>
            </Link>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}
