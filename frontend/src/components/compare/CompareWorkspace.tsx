"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import { ApiError, getCompareProducts, searchProducts } from "../../lib/api";
import {
  MAX_COMPARE_ITEMS,
  addCompareSlug,
  clearCompareSlugs,
  getCompareSlugs,
  normalizeCompareSlugs,
  persistCompareSlugs,
  removeCompareSlug,
  subscribeCompare,
} from "../../lib/compare";
import type {
  CompareProduct,
  CompareResponse,
  ProductCard,
} from "../../lib/types";
import {
  calcDiscountPercent,
  cn,
  formatPersianNumber,
  formatSpecValue,
  formatToman,
  resolveMediaUrl,
} from "../../lib/utils";

export interface CompareWorkspaceProps {
  initialSlugs?: string[];
}

function syncCompareUrl(slugs: string[]) {
  if (typeof window === "undefined") return;
  const query = slugs.length > 0 ? `?slugs=${encodeURIComponent(slugs.join(","))}` : "";
  const target = `/compare${query}`;
  const current = `${window.location.pathname}${window.location.search}`;
  if (current !== target) {
    window.history.replaceState(null, "", target);
  }
}

function getCompareAvailability(product: CompareProduct) {
  const price = product.price_toman > 0 ? product.price_toman : product.min_price_toman;
  const callForPrice = product.availability_status === "call_for_price" || price <= 0;
  const inStock =
    !callForPrice &&
    product.availability_status === "in_stock" &&
    product.has_stock;
  return { callForPrice, inStock };
}

/* -------------------------------------------------------------------------- */
/* Quick Product Picker                                                       */
/* -------------------------------------------------------------------------- */
interface PickerCategory {
  slug: string;
  name: string;
}

interface ProductPickerProps {
  selectedSlugs: string[];
  categories?: PickerCategory[];
  defaultCategorySlug?: string;
  onAdded?: (slug: string) => void;
  autoFocus?: boolean;
}

function readPickerCategory(product: ProductCard): PickerCategory | null {
  const candidate = product as unknown as {
    category_slug?: unknown;
    category_name?: unknown;
  };
  if (
    typeof candidate.category_slug === "string" &&
    candidate.category_slug.trim() &&
    typeof candidate.category_name === "string" &&
    candidate.category_name.trim()
  ) {
    return {
      slug: candidate.category_slug.trim(),
      name: candidate.category_name.trim(),
    };
  }
  return null;
}

function ProductPicker({
  selectedSlugs,
  categories = [],
  defaultCategorySlug = "",
  onAdded,
  autoFocus = false,
}: ProductPickerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(defaultCategorySlug);
  const [results, setResults] = useState<ProductCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await searchProducts(
          {
            q: query.trim(),
            page_size: 10,
            ...(category ? { category } : {}),
          },
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setResults(response.items ?? []);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, category]);

  const visibleResults = useMemo(
    () => results.filter((product) => !selectedSlugs.includes(product.slug)),
    [results, selectedSlugs],
  );

  const availableCategories = useMemo(() => {
    const bySlug = new Map<string, PickerCategory>();
    for (const item of categories) {
      if (item.slug && item.name) bySlug.set(item.slug, item);
    }
    for (const product of results) {
      const item = readPickerCategory(product);
      if (item && !bySlug.has(item.slug)) bySlug.set(item.slug, item);
    }
    return Array.from(bySlug.values());
  }, [categories, results]);

  const full = selectedSlugs.length >= MAX_COMPARE_ITEMS;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="relative">
        <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="جستجوی نام محصول، برند یا دسته‌بندی…"
          aria-label="جستجوی محصول برای افزودن به مقایسه"
          className="h-12 w-full rounded-2xl border border-slate-200/90 bg-slate-50/70 pr-10 pl-10 text-[12.5px] font-semibold text-slate-800 outline-none transition-all placeholder:font-medium placeholder:text-slate-400 focus:border-blue-500/60 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="پاک کردن جستجو"
            className="absolute left-3 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="فیلتر سریع دسته‌بندی"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => setCategory("")}
          aria-pressed={category === ""}
          className={cn(
            "rounded-full border px-3 py-1.5 text-[10.5px] font-extrabold transition-all duration-200",
            category === ""
              ? "border-blue-600 bg-blue-600 text-white shadow-[0_10px_20px_-14px_rgba(37,99,235,0.9)]"
              : "border-slate-200/90 bg-white text-slate-600 hover:border-blue-300/80 hover:text-blue-700",
          )}
        >
          همه دسته‌ها
        </button>
        {availableCategories.map((item) => {
          const active = category === item.slug;
          return (
            <button
              key={`picker-category-${item.slug}`}
              type="button"
              onClick={() => setCategory(active ? "" : item.slug)}
              aria-pressed={active}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[10.5px] font-extrabold transition-all duration-200",
                active
                  ? "border-blue-600 bg-blue-600 text-white shadow-[0_10px_20px_-14px_rgba(37,99,235,0.9)]"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-blue-300/80 hover:text-blue-700",
              )}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 px-1 text-[10.5px] font-semibold text-slate-500">
        <span>
          {loading
            ? "در حال جستجو در موجودی فروشگاه…"
            : `${formatPersianNumber(visibleResults.length)} محصول قابل افزودن`}
        </span>
        <span className="tabular-nums">
          {formatPersianNumber(selectedSlugs.length)} از {formatPersianNumber(MAX_COMPARE_ITEMS)} انتخاب شده
        </span>
      </div>

      {loading ? (
        <div className="space-y-2.5" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`picker-skeleton-${index}`}
              className="flex animate-pulse items-center gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/60 p-2.5"
            >
              <span className="h-14 w-14 shrink-0 rounded-xl bg-slate-200/80" />
              <span className="flex flex-1 flex-col gap-2">
                <span className="h-3 w-2/3 rounded bg-slate-200/80" />
                <span className="h-2.5 w-1/3 rounded bg-slate-200/70" />
              </span>
              <span className="h-8 w-24 rounded-xl bg-slate-200/80" />
            </div>
          ))}
        </div>
      ) : visibleResults.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
          <Search className="h-6 w-6 text-slate-300" />
          <p className="text-[12px] font-bold text-slate-600">
            {results.length > 0
              ? "همه محصولات این فهرست قبلاً انتخاب شده‌اند."
              : "محصولی با این عبارت پیدا نشد."}
          </p>
          <p className="text-[11px] leading-6 text-slate-400">
            {results.length > 0
              ? "دسته‌بندی دیگری را انتخاب کنید یا عبارت جستجو را تغییر دهید."
              : "نام برند، مدل یا دسته‌بندی دیگری را امتحان کنید."}
          </p>
        </div>
      ) : (
        <div className="grid max-h-[400px] gap-2.5 overflow-y-auto pl-1">
          {visibleResults.map((product) => {
            const imageSrc = resolveMediaUrl(product.primary_image_url);
            return (
              <button
                key={product.slug}
                type="button"
                disabled={full}
                title={
                  full ? "حداکثر ۴ محصول قابل مقایسه است" : `افزودن ${product.title} به مقایسه`
                }
                onClick={() => {
                  const result = addCompareSlug(product.slug);
                  if (result.added) onAdded?.(product.slug);
                }}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 text-right transition-all duration-200",
                  full
                    ? "cursor-not-allowed opacity-60"
                    : "hover:border-blue-300/70 hover:bg-blue-50/30 hover:shadow-[0_16px_34px_-28px_rgba(37,99,235,0.55)]",
                )}
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/70 bg-[radial-gradient(circle_at_50%_20%,#ffffff_0%,#f8fafc_55%,#eef2f7_100%)] p-1.5">
                  {imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageSrc}
                      alt={product.title}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Layers className="h-5 w-5 text-slate-300" />
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-extrabold text-slate-900">
                    {product.title}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-400">
                    {product.brand_name ? <span>{product.brand_name}</span> : null}
                    <span className="tabular-nums text-slate-600">
                      {product.min_price_toman > 0
                        ? formatToman(product.min_price_toman)
                        : "استعلام قیمت"}
                    </span>
                  </span>
                </span>

                <span
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-extrabold transition-all duration-200",
                    full
                      ? "border border-slate-200 bg-slate-100 text-slate-400"
                      : "border border-blue-200/80 bg-blue-600 text-white shadow-[0_10px_20px_-14px_rgba(37,99,235,0.9)] group-hover:bg-blue-500",
                  )}
                >
                  {full ? (
                    "ظرفیت کامل"
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      افزودن
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Workspace                                                                  */
/* -------------------------------------------------------------------------- */
export function CompareWorkspace({ initialSlugs = [] }: CompareWorkspaceProps) {
  const normalizedInitial = useMemo(
    () => normalizeCompareSlugs(initialSlugs),
    [initialSlugs],
  );
  const initialKey = normalizedInitial.join(",");

  const [slugs, setSlugs] = useState<string[]>(normalizedInitial);
  const [hydrated, setHydrated] = useState(false);
  const [response, setResponse] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  // Hydrate from `?slugs=` first, otherwise fall back to localStorage, then
  // subscribe to the unified compare store.
  useEffect(() => {
    const fromUrl = initialKey ? normalizeCompareSlugs(initialKey.split(",")) : [];
    const stored = getCompareSlugs();
    const next = fromUrl.length > 0 ? fromUrl : stored;

    if (next.length > 0) {
      persistCompareSlugs(next, {}, true);
    }
    setSlugs(next);
    syncCompareUrl(next);
    setHydrated(true);

    return subscribeCompare((updated) => {
      const normalized = normalizeCompareSlugs(updated);
      setSlugs(normalized);
      syncCompareUrl(normalized);
    });
  }, [initialKey]);

  // Fetch comparison payload whenever the selected slugs change.
  useEffect(() => {
    if (!hydrated) return;
    if (slugs.length === 0) {
      setResponse(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getCompareProducts(slugs)
      .then((result) => {
        if (cancelled) return;
        const returned = new Set(result.products.map((product) => product.slug));
        const valid = slugs.filter((slug) => returned.has(slug));
        setResponse(result);
        if (valid.length !== slugs.length) {
          if (valid.length > 0) {
            persistCompareSlugs(valid, {}, true);
          } else {
            clearCompareSlugs();
          }
        }
      })
      .catch((cause) => {
        if (cancelled) return;
        setResponse(null);
        setError(
          cause instanceof ApiError
            ? cause.detail
            : "دریافت اطلاعات مقایسه ناموفق بود؛ لطفاً دوباره تلاش کنید.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slugs, hydrated, reloadTick]);

  useEffect(() => {
    if (!pickerOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [pickerOpen]);

  const orderedProducts = useMemo(() => {
    const bySlug = new Map(
      (response?.products ?? []).map((product) => [product.slug, product]),
    );
    return slugs
      .map((slug) => bySlug.get(slug))
      .filter((product): product is CompareProduct => Boolean(product));
  }, [response, slugs]);

  const canFilterDifferences = orderedProducts.length >= 2;

  useEffect(() => {
    if (!canFilterDifferences) setOnlyDifferences(false);
  }, [canFilterDifferences]);

  const onlyDifferencesActive = onlyDifferences && canFilterDifferences;

  const diffCount = useMemo(() => {
    return (response?.spec_groups ?? []).reduce(
      (sum, group) =>
        sum + group.rows.filter((row) => row.has_difference).length,
      0,
    );
  }, [response]);

  const visibleGroups = useMemo(() => {
    return (response?.spec_groups ?? [])
      .map((group) => ({
        ...group,
        rows: onlyDifferencesActive
          ? group.rows.filter((row) => row.has_difference)
          : group.rows,
      }))
      .filter((group) => group.rows.length > 0);
  }, [response, onlyDifferencesActive]);

  const pickerCategories = useMemo<PickerCategory[]>(() => {
    const seen = new Set<string>();
    const options: PickerCategory[] = [];
    for (const product of orderedProducts) {
      const slug = (product.category_slug ?? "").trim();
      const name = (product.category_name ?? "").trim();
      if (!slug || !name || seen.has(slug)) continue;
      seen.add(slug);
      options.push({ slug, name });
    }
    return options;
  }, [orderedProducts]);

  const firstProductCategorySlug = useMemo(() => {
    const first = orderedProducts[0];
    const slug = (first?.category_slug ?? "").trim();
    const name = (first?.category_name ?? "").trim();
    return slug && name ? slug : "";
  }, [orderedProducts]);

  const showTable = !error && orderedProducts.length >= 1;
  const showLoading =
    !error && orderedProducts.length === 0 && slugs.length > 0 && (loading || !hydrated);
  const showEmptyPrompt = !error && !showLoading && slugs.length === 0;
  const showAddColumn = showTable && orderedProducts.length < MAX_COMPARE_ITEMS;

  return (
    <div dir="rtl" className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      {/* Header */}
      <header className="relative overflow-hidden rounded-[30px] border border-slate-200/80 bg-white p-6 shadow-[0_30px_70px_-52px_rgba(15,23,42,0.45)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-blue-100/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-cyan-100/60 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-orange-50 px-3 py-1.5 text-[10.5px] font-extrabold text-orange-700">
              <Scale className="h-3.5 w-3.5" />
              ابزار مقایسه هوشمند رایا جور
            </span>
            <h1 className="mt-4 text-[1.65rem] font-black leading-[1.45] tracking-tight text-slate-950 sm:text-[2rem]">
              مقایسه دقیق محصولات، بدون حدس و گمان
            </h1>
            <p className="mt-3 text-[12.5px] leading-8 text-slate-500 sm:text-[13px]">
              ۱ تا ۴ محصول را کنار هم بگذارید، مشخصات فنی را ردیف‌به‌ردیف ببینید و
              فقط تفاوت‌های واقعی را بررسی کنید؛ قیمت‌ها و موجودی لحظه‌ای از فروشگاه خوانده می‌شود.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[10.5px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5">
                <Check className="h-3 w-3 text-emerald-600" />
                مقایسه تا ۴ محصول
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5">
                <Sparkles className="h-3 w-3 text-blue-600" />
                نمایش فقط تفاوت‌ها
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                قیمت زنده تومانی
              </span>
            </div>
          </div>
          <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-[26px] border border-blue-200/70 bg-[linear-gradient(135deg,#EFF6FF_0%,#ECFEFF_100%)] text-blue-600 shadow-inner sm:flex">
            <Scale className="h-10 w-10 stroke-[1.5]" />
          </div>
        </div>
      </header>

      {/* Loading skeleton */}
      {showLoading ? (
        <div className="mt-6 animate-pulse overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="h-8 w-48 rounded-xl bg-slate-200/80" />
            <div className="h-9 w-32 rounded-xl bg-slate-200/70" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={`table-skeleton-${index}`}
                className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4"
              >
                <div className="h-28 w-full rounded-xl bg-slate-200/70" />
                <div className="mt-3 h-3 w-4/5 rounded bg-slate-200/80" />
                <div className="mt-2 h-3 w-1/2 rounded bg-slate-200/70" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Error */}
      {error ? (
        <section className="mt-6 flex flex-col items-center justify-center gap-3 rounded-3xl border border-rose-200/80 bg-rose-50/50 px-5 py-10 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-200 bg-white text-rose-500">
            <AlertCircle className="h-6 w-6" />
          </span>
          <h2 className="text-[14px] font-extrabold text-slate-900">
            دریافت جدول مقایسه ناموفق بود
          </h2>
          <p className="max-w-md text-[12px] leading-7 text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => setReloadTick((value) => value + 1)}
            className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-[12px] font-extrabold text-white transition-colors hover:bg-blue-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            تلاش دوباره
          </button>
        </section>
      ) : null}

      {/* Empty state with embedded picker */}
      {showEmptyPrompt ? (
        <section className="mt-6 grid gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-4 rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(15,23,42,0.4)] sm:p-6 lg:col-span-5">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50 px-3 py-1.5 text-[10.5px] font-extrabold text-blue-700">
              <Layers className="h-3.5 w-3.5" />
              شروع یک مقایسه تازه
            </span>
            <h2 className="text-[19px] font-black leading-9 text-slate-950">
              محصول اول را برای مقایسه انتخاب کنید
            </h2>
            <p className="text-[12px] leading-8 text-slate-500">
              از جستجوی سریع کنار همین صفحه، اولین محصول را انتخاب کنید؛ سپس
              می‌توانید تا ۳ محصول دیگر را از کادر «افزودن محصول برای مقایسه» در
              جدول اضافه کنید. انتخاب‌ها در سبد مقایسه شما ذخیره می‌شود.
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex h-11 w-fit items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-4 text-[11.5px] font-extrabold text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.95)] transition-all duration-200 hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              افزودن محصول اول
            </button>
            <ol className="space-y-2.5 text-[11.5px] leading-7 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-black text-white">
                  ۱
                </span>
                محصول اول را جستجو و به لیست مقایسه اضافه کنید.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-blue-700">
                  ۲
                </span>
                محصولات دوم تا چهارم را از کادر «افزودن محصول برای مقایسه» کنار جدول اضافه کنید.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-blue-700">
                  ۳
                </span>
                در جدول، فقط تفاوت‌های مشخصات را با یک کلیک ببینید.
              </li>
            </ol>
          </div>

          <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(15,23,42,0.4)] sm:p-6 lg:col-span-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-black text-slate-950">
                  <Search className="h-4 w-4 text-blue-600" />
                  انتخاب سریع محصولات
                </h2>
                <p className="mt-1.5 text-[11px] leading-6 text-slate-500">
                  جستجو در محصولات فروشگاه و افزودن مستقیم به لیست مقایسه
                </p>
              </div>
            </div>
            <div className="mt-4">
              <ProductPicker selectedSlugs={slugs} />
            </div>
          </div>
        </section>
      ) : null}

      {/* Comparison table */}
      {showTable ? (
        <section className="mt-6" aria-label="جدول مقایسه محصولات">
          {/* Control bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_18px_44px_-38px_rgba(15,23,42,0.45)] sm:p-4">
            <button
              type="button"
              role="switch"
              aria-checked={onlyDifferencesActive}
              aria-disabled={!canFilterDifferences}
              disabled={!canFilterDifferences}
              onClick={() => {
                if (!canFilterDifferences) return;
                setOnlyDifferences((value) => !value);
              }}
              className={cn(
                "group inline-flex items-center gap-3 rounded-xl text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2",
                !canFilterDifferences && "cursor-not-allowed opacity-50",
              )}
            >
              <span
                dir="ltr"
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200",
                  onlyDifferencesActive
                    ? "border-blue-600 bg-blue-600"
                    : "border-slate-300 bg-slate-200",
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200",
                    onlyDifferencesActive ? "translate-x-[22px]" : "translate-x-[3px]",
                  )}
                />
              </span>
              <span className="flex flex-col">
                <span className="text-[12.5px] font-extrabold text-slate-900">
                  فقط تفاوت‌ها
                </span>
                <span className="text-[10.5px] font-medium text-slate-500 tabular-nums">
                  {canFilterDifferences
                    ? `${formatPersianNumber(diffCount)} ردیف متفاوت در مشخصات`
                    : "پس از افزودن محصول دوم فعال می‌شود"}
                </span>
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {loading ? (
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-blue-600">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  به‌روزرسانی…
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[10.5px] font-bold text-slate-600 tabular-nums">
                <Scale className="h-3 w-3 text-blue-600" />
                {formatPersianNumber(orderedProducts.length)} محصول در مقایسه
              </span>
              {orderedProducts.length < MAX_COMPARE_ITEMS ? (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-blue-200/80 bg-blue-50 px-3 text-[11px] font-extrabold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100/70"
                >
                  <Plus className="h-3.5 w-3.5" />
                  افزودن محصول
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => clearCompareSlugs()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 text-[11px] font-bold text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                پاک کردن همه
              </button>
            </div>
          </div>

          {/* Single-product info banner */}
          {orderedProducts.length === 1 ? (
            <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-[11.5px] font-bold leading-7 text-blue-900">
                <Sparkles className="mt-1 h-4 w-4 shrink-0 text-blue-600" />
                ۱ محصول انتخاب شده است؛ برای مشاهده تفاوت‌ها، محصول دوم را از کادر کنار اضافه کنید
              </p>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-[11px] font-extrabold text-white shadow-[0_12px_24px_-16px_rgba(37,99,235,0.9)] transition-colors hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" />
                افزودن محصول دوم
              </button>
            </div>
          ) : null}

          {/* Table */}
          <div className="mt-4 overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-[0_28px_70px_-52px_rgba(15,23,42,0.5)] lg:overflow-visible">
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-right">
              <thead className="sticky top-0 z-20">
                <tr>
                  <th
                    scope="col"
                    className="sticky right-0 z-30 w-[190px] min-w-[176px] border-b border-l border-slate-200/80 bg-white/95 p-4 align-bottom text-right backdrop-blur"
                  >
                    <span className="flex flex-col gap-1">
                      <span className="text-[12px] font-black text-slate-900">
                        محصولات انتخاب‌شده
                      </span>
                      <span className="text-[10px] font-medium leading-5 text-slate-400">
                        برای مشاهده همه ستون‌ها در موبایل، جدول را افقی بکشید.
                      </span>
                    </span>
                  </th>

                  {orderedProducts.map((product, index) => {
                    const imageSrc = resolveMediaUrl(product.primary_image_url);
                    const price =
                      product.price_toman > 0
                        ? product.price_toman
                        : product.min_price_toman;
                    const compareAt =
                      product.compare_at_price_toman &&
                      product.compare_at_price_toman > price
                        ? product.compare_at_price_toman
                        : null;
                    const discount = calcDiscountPercent(price, compareAt);
                    const { inStock, callForPrice } = getCompareAvailability(product);

                    return (
                      <th
                        key={product.slug}
                        scope="col"
                        className={cn(
                          "min-w-[225px] border-b border-l border-slate-200/80 bg-white/95 p-4 align-top text-right font-normal backdrop-blur last:border-l-0",
                          index === 0 && "bg-[radial-gradient(circle_at_50%_0%,#FFFFFF_0%,#F8FAFC_100%)]",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex max-w-[70%] items-center rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                            <span className="truncate">{product.brand_name || "رایا جور"}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCompareSlug(product.slug)}
                            aria-label={`حذف ${product.title} از مقایسه`}
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <Link
                          href={`/products/${product.slug}`}
                          className="group mt-3 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200/70 bg-[radial-gradient(circle_at_50%_18%,#ffffff_0%,#f8fafc_48%,#eef2f7_100%)] p-3"
                        >
                          {imageSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imageSrc}
                              alt={product.title}
                              loading="lazy"
                              className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <Layers className="h-8 w-8 text-slate-300" />
                          )}
                        </Link>

                        <Link
                          href={`/products/${product.slug}`}
                          className="mt-3 line-clamp-2 text-[12.5px] font-extrabold leading-6 text-slate-950 transition-colors hover:text-blue-700"
                        >
                          {product.title}
                        </Link>

                        {product.default_variant_title ? (
                          <p className="mt-1.5 line-clamp-1 text-[10px] font-semibold text-slate-400">
                            {product.default_variant_title}
                          </p>
                        ) : null}

                        <div className="mt-3 flex flex-wrap items-end gap-x-2 gap-y-1">
                          <span className="text-[15px] font-black text-slate-950 tabular-nums">
                            {price > 0 ? formatToman(price) : "استعلام قیمت"}
                          </span>
                          {discount > 0 ? (
                            <span className="rounded-full border border-orange-200/80 bg-orange-50 px-2 py-0.5 text-[9.5px] font-extrabold text-orange-700 tabular-nums">
                              {formatPersianNumber(discount)}٪ تخفیف
                            </span>
                          ) : null}
                        </div>
                        {compareAt ? (
                          <p className="mt-0.5 text-[10.5px] font-medium text-slate-400 line-through tabular-nums">
                            {formatToman(compareAt)}
                          </p>
                        ) : null}

                        <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] font-bold">
                          {inStock ? (
                            <>
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              <span className="text-emerald-700">موجود و آماده ارسال</span>
                            </>
                          ) : callForPrice ? (
                            <>
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              <span className="text-amber-700">تماس برای استعلام قیمت</span>
                            </>
                          ) : (
                            <>
                              <span className="h-2 w-2 rounded-full bg-slate-300" />
                              <span className="text-slate-500">ناموجود</span>
                            </>
                          )}
                        </div>

                        <Link
                          href={`/products/${product.slug}`}
                          className="mt-3.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-3 text-[11px] font-extrabold text-white shadow-[0_12px_22px_-16px_rgba(37,99,235,0.9)] transition-all hover:brightness-110"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          مشاهده و خرید
                        </Link>
                      </th>
                    );
                  })}

                  {showAddColumn ? (
                    <th
                      scope="col"
                      className="min-w-[190px] border-b border-slate-200/80 bg-slate-50/60 p-4 align-top text-right font-normal"
                    >
                      <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                        className="group flex min-h-[280px] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-blue-300/80 bg-white/70 p-4 text-center transition-all duration-200 hover:border-blue-500 hover:bg-blue-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2"
                      >
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200/80 bg-blue-50 text-blue-600 transition-transform duration-200 group-hover:scale-105">
                          <Plus className="h-5 w-5" />
                        </span>
                        <span className="text-[12.5px] font-black leading-6 text-slate-900">
                          افزودن محصول برای مقایسه
                        </span>
                        <span className="text-[10.5px] font-semibold leading-5 text-slate-500">
                          {orderedProducts.length === 1
                            ? "محصول دوم را انتخاب کنید"
                            : "یک محصول دیگر به جدول اضافه کنید"}
                        </span>
                      </button>
                    </th>
                  ) : null}
                </tr>
              </thead>

              {visibleGroups.map((group, groupIndex) => (
                <tbody key={`${group.group_name}-${groupIndex}`}>
                  <tr>
                    <th
                      colSpan={orderedProducts.length + 1 + (showAddColumn ? 1 : 0)}
                      scope="colgroup"
                      className="sticky right-0 border-b border-slate-200/80 bg-slate-50/95 px-4 py-2.5 text-right text-[11.5px] font-extrabold text-slate-700"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-blue-600" />
                        {group.group_name}
                      </span>
                    </th>
                  </tr>

                  {group.rows.map((row, rowIndex) => {
                    const isDifferent = row.has_difference;
                    return (
                      <tr
                        key={`${row.attribute_name}-${rowIndex}`}
                        className={cn(
                          "transition-colors",
                          isDifferent ? "bg-blue-50/55" : "hover:bg-slate-50/60",
                        )}
                      >
                        <th
                          scope="row"
                          className={cn(
                            "sticky right-0 z-10 border-b border-l border-slate-100 px-4 py-3.5 text-right align-top text-[11.5px] font-bold leading-6",
                            isDifferent
                              ? "bg-blue-50 text-slate-900"
                              : "bg-white text-slate-600",
                          )}
                        >
                          <span className="flex flex-col gap-1">
                            <span>{row.attribute_name}</span>
                            {row.unit ? (
                              <span className="text-[10px] font-medium text-slate-400">
                                {row.unit}
                              </span>
                            ) : null}
                            {isDifferent ? (
                              <span className="inline-flex w-fit items-center gap-1 rounded-full border border-orange-200/80 bg-orange-50 px-2 py-0.5 text-[9.5px] font-extrabold text-orange-700">
                                متفاوت
                              </span>
                            ) : null}
                          </span>
                        </th>

                        {orderedProducts.map((product, index) => {
                          const rawValue = row.values[index] ?? "";
                          const displayValue = rawValue
                            ? formatSpecValue({ value: rawValue, unit: row.unit })
                            : "—";
                          return (
                            <td
                              key={`${product.slug}-${rowIndex}`}
                              className={cn(
                                "border-b border-l border-slate-100 px-4 py-3.5 align-top text-[12px] leading-7 tabular-nums last:border-l-0",
                                isDifferent
                                  ? "bg-blue-50/55 font-bold text-slate-900"
                                  : "text-slate-600",
                              )}
                            >
                              {displayValue}
                            </td>
                          );
                        })}

                        {showAddColumn ? (
                          <td
                            aria-hidden="true"
                            className="border-b border-slate-100 bg-slate-50/30"
                          />
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              ))}
            </table>

            {visibleGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                <Layers className="h-7 w-7 text-slate-300" />
                <p className="text-[12.5px] font-bold text-slate-600">
                  {onlyDifferencesActive
                    ? "هیچ تفاوت مشخصی در مشخصات ثبت‌شده این محصولات پیدا نشد."
                    : "مشخصات قابل مقایسه‌ای برای این محصولات ثبت نشده است."}
                </p>
                {onlyDifferencesActive ? (
                  <button
                    type="button"
                    onClick={() => setOnlyDifferences(false)}
                    className="mt-1 text-[11px] font-extrabold text-blue-700 hover:text-blue-800"
                  >
                    نمایش همه مشخصات
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <p className="mt-3 flex items-center gap-1.5 px-1 text-[10.5px] font-medium leading-6 text-slate-400">
            <Sparkles className="h-3 w-3 text-blue-500" />
            ردیف‌های آبی‌رنگ، تفاوت‌های واقعی بین محصولات انتخاب‌شده را نشان می‌دهند.
          </p>
        </section>
      ) : null}

      {/* Add product slide-over drawer */}
      <AnimatePresence>
        {pickerOpen ? (
          <motion.div
            key="compare-picker-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-sm"
            onClick={() => setPickerOpen(false)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="افزودن محصول برای مقایسه"
              dir="rtl"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              onClick={(event) => event.stopPropagation()}
              className="absolute inset-y-0 left-0 flex h-full w-full max-w-lg flex-col overflow-hidden border-r border-slate-200/80 bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                <div>
                  <h2 className="flex items-center gap-2 text-[14.5px] font-black text-slate-950">
                    <Plus className="h-4 w-4 text-blue-600" />
                    افزودن محصول برای مقایسه
                  </h2>
                  <p className="mt-1 text-[11px] leading-6 text-slate-500">
                    {orderedProducts.length === 1
                      ? "محصول دوم را از همان دسته یا سایر دسته‌ها انتخاب کنید؛ جدول بلافاصله به‌روز می‌شود."
                      : "تا ۴ محصول را می‌توانید هم‌زمان مقایسه کنید؛ پس از افزودن، جدول به‌روز می‌شود."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="بستن کشوی انتخاب محصول"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                <ProductPicker
                  selectedSlugs={slugs}
                  categories={pickerCategories}
                  defaultCategorySlug={firstProductCategorySlug}
                  autoFocus
                  onAdded={() => {
                    if (getCompareSlugs().length >= MAX_COMPARE_ITEMS) {
                      setPickerOpen(false);
                    }
                  }}
                />
              </div>
              <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                <p className="text-[10.5px] font-semibold leading-6 text-slate-500">
                  با افزودن هر محصول، آدرس صفحه و جدول مقایسه بلافاصله به‌روزرسانی می‌شود.
                </p>
              </div>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
