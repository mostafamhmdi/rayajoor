"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import {
  type CatalogQueryState,
  type CatalogSort,
  CATALOG_SORT_OPTIONS,
  countActiveCatalogFilters,
  serializeCatalogQuery,
} from "../../lib/catalog";
import type { Category, FiltersResponse, SearchResponse } from "../../lib/types";
import {
  cn,
  formatPersianNumber,
  formatToman,
  parseTomanInput,
  toEnglishDigits,
} from "../../lib/utils";
import { Button, buttonVariants } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { ProductCard } from "./ProductCard";

export interface CatalogExplorerProps {
  initialResults: SearchResponse;
  initialFilters: FiltersResponse;
  initialQuery: CatalogQueryState;
  categories: Category[];
  lockedCategory?: Category | null;
}

const PRICE_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}> = [
  { id: "under-10m", label: "زیر ۱۰ میلیون", min: null, max: 10_000_000 },
  { id: "10m-25m", label: "۱۰ تا ۲۵ میلیون", min: 10_000_000, max: 25_000_000 },
  { id: "over-25m", label: "بالای ۲۵ میلیون", min: 25_000_000, max: null },
];

function FilterSection({
  title,
  hint,
  defaultOpen = true,
  children,
}: {
  title: string;
  hint?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-slate-100 pt-5 first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-right"
      >
        <span className="min-w-0">
          <span className="block text-[12px] font-extrabold text-slate-800">{title}</span>
          {hint ? (
            <span className="mt-0.5 block text-[10px] font-medium text-slate-400">{hint}</span>
          ) : null}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="pt-3">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FilterCheckbox({
  checked,
  label,
  count,
  onChange,
}: {
  checked: boolean;
  label: string;
  count?: number;
  onChange: () => void;
}) {
  return (
    <label className="group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-[11.5px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900">
      <span className="flex min-w-0 items-center gap-2">
        <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
        <span
          className={cn(
            "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500/40 peer-focus-visible:ring-offset-1",
            checked
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-slate-300 bg-white group-hover:border-blue-400",
          )}
        >
          {checked ? <Check className="h-3 w-3 stroke-[3]" /> : null}
        </span>
        <span className="truncate">{label}</span>
      </span>
      {typeof count === "number" ? (
        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 tabular-nums">
          {formatPersianNumber(count)}
        </span>
      ) : null}
    </label>
  );
}

function getPageWindow(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set<number>([1, total, current, current - 1, current + 1]);
  if (current <= 3) {
    pages.add(2);
    pages.add(3);
  }
  if (current >= total - 2) {
    pages.add(total - 1);
    pages.add(total - 2);
  }
  return Array.from(pages)
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
}

export function CatalogExplorer({
  initialResults,
  initialFilters,
  initialQuery,
  categories,
  lockedCategory = null,
}: CatalogExplorerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const lockedSlug = lockedCategory?.slug ?? null;
  const basePath = lockedCategory ? `/category/${lockedCategory.slug}` : "/products";

  const [query, setQuery] = useState<CatalogQueryState>(initialQuery);
  const queryRef = useRef<CatalogQueryState>(initialQuery);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const resultsTopRef = useRef<HTMLDivElement>(null);

  const initialKey = useMemo(
    () => serializeCatalogQuery(initialQuery, { lockedCategorySlug: lockedSlug }),
    [initialQuery, lockedSlug],
  );
  const appliedPropKey = useRef(initialKey);

  useEffect(() => {
    if (appliedPropKey.current !== initialKey) {
      appliedPropKey.current = initialKey;
      queryRef.current = initialQuery;
      setQuery(initialQuery);
    }
  }, [initialKey, initialQuery]);

  /* Lock body scroll + close mobile drawer with Escape. */
  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen]);

  const updateQuery = (patch: Partial<CatalogQueryState>) => {
    const previous = queryRef.current;
    const next: CatalogQueryState = {
      ...previous,
      ...patch,
      category: lockedSlug ?? (patch.category !== undefined ? patch.category : previous.category),
    };
    if (lockedSlug) next.category = lockedSlug;
    queryRef.current = next;
    setQuery(next);

    const qs = serializeCatalogQuery(next, { lockedCategorySlug: lockedSlug });
    const href = `${basePath}${qs ? `?${qs}` : ""}`;
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  };

  const resetFilters = () => {
    updateQuery({
      q: "",
      category: lockedSlug ?? "",
      brands: [],
      minPrice: null,
      maxPrice: null,
      inStockOnly: false,
      sort: "featured",
      page: 1,
      specs: {},
    });
  };

  /* Debounced search-within-results input. */
  const [searchText, setSearchText] = useState(initialQuery.q);
  useEffect(() => {
    setSearchText(query.q);
  }, [query.q]);
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === query.q) return;
    const timer = window.setTimeout(() => {
      updateQuery({ q: trimmed, page: 1 });
    }, 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  /* Local price inputs applied on submit (Enter or button). */
  const [minInput, setMinInput] = useState(
    initialQuery.minPrice !== null ? String(initialQuery.minPrice) : "",
  );
  const [maxInput, setMaxInput] = useState(
    initialQuery.maxPrice !== null ? String(initialQuery.maxPrice) : "",
  );
  useEffect(() => {
    setMinInput(query.minPrice !== null ? String(query.minPrice) : "");
  }, [query.minPrice]);
  useEffect(() => {
    setMaxInput(query.maxPrice !== null ? String(query.maxPrice) : "");
  }, [query.maxPrice]);

  const applyPriceInputs = () => {
    const nextMin = parseTomanInput(minInput);
    const nextMax = parseTomanInput(maxInput);
    if (nextMin === query.minPrice && nextMax === query.maxPrice) return;
    updateQuery({ minPrice: nextMin, maxPrice: nextMax, page: 1 });
  };

  const handlePriceSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyPriceInputs();
  };

  const toggleBrand = (slug: string) => {
    const exists = query.brands.includes(slug);
    const brands = exists
      ? query.brands.filter((item) => item !== slug)
      : [...query.brands, slug];
    updateQuery({ brands, page: 1 });
  };

  const selectCategory = (slug: string) => {
    if ((lockedSlug ?? query.category) === slug) return;
    if (lockedSlug) return;
    updateQuery({ category: slug, brands: [], specs: {}, page: 1 });
  };

  const toggleSpec = (slug: string, value: string) => {
    const specs = { ...query.specs };
    if (specs[slug] === value) {
      delete specs[slug];
    } else {
      specs[slug] = value;
    }
    updateQuery({ specs, page: 1 });
  };

  const removeSpec = (slug: string) => {
    const specs = { ...query.specs };
    delete specs[slug];
    updateQuery({ specs, page: 1 });
  };

  const goToPage = (page: number) => {
    if (page === query.page) return;
    updateQuery({ page });
    window.requestAnimationFrame(() => {
      resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const activeCount = countActiveCatalogFilters(query, { lockedCategorySlug: lockedSlug });
  const specAttributes = useMemo(() => {
    const bySlug = new Map<string, FiltersResponse["attributes"][number]>();
    for (const attribute of initialFilters.attributes) {
      if (attribute.values.length === 0) continue;
      const existing = bySlug.get(attribute.slug);
      if (!existing) {
        bySlug.set(attribute.slug, {
          ...attribute,
          values: attribute.values.map((value) => ({ ...value })),
        });
        continue;
      }
      const mergedValues = new Map(
        existing.values.map((value) => [value.value, value]),
      );
      for (const value of attribute.values) {
        const current = mergedValues.get(value.value);
        if (current) {
          mergedValues.set(value.value, {
            ...current,
            count: current.count + value.count,
          });
        } else {
          mergedValues.set(value.value, { ...value });
        }
      }
      bySlug.set(attribute.slug, {
        ...existing,
        values: Array.from(mergedValues.values()),
      });
    }
    return Array.from(bySlug.values());
  }, [initialFilters.attributes]);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (query.q.trim()) {
      chips.push({
        key: "q",
        label: `جست‌وجو: ${query.q.trim()}`,
        onRemove: () => updateQuery({ q: "", page: 1 }),
      });
    }
    if (!lockedSlug && query.category) {
      const category = categories.find((item) => item.slug === query.category);
      chips.push({
        key: "category",
        label: `دسته: ${category?.name ?? query.category}`,
        onRemove: () => updateQuery({ category: "", brands: [], specs: {}, page: 1 }),
      });
    }
    for (const brandSlug of query.brands) {
      const brand = initialFilters.brands.find((item) => item.slug === brandSlug);
      chips.push({
        key: `brand-${brandSlug}`,
        label: `برند: ${brand?.name ?? brandSlug}`,
        onRemove: () => toggleBrand(brandSlug),
      });
    }
    if (query.minPrice !== null) {
      chips.push({
        key: "min-price",
        label: `از ${formatToman(query.minPrice)}`,
        onRemove: () => updateQuery({ minPrice: null, page: 1 }),
      });
    }
    if (query.maxPrice !== null) {
      chips.push({
        key: "max-price",
        label: `تا ${formatToman(query.maxPrice)}`,
        onRemove: () => updateQuery({ maxPrice: null, page: 1 }),
      });
    }
    if (query.inStockOnly) {
      chips.push({
        key: "in-stock",
        label: "فقط کالاهای موجود",
        onRemove: () => updateQuery({ inStockOnly: false, page: 1 }),
      });
    }
    for (const slug of Object.keys(query.specs)) {
      const rawValue = query.specs[slug];
      const attribute = initialFilters.attributes.find((item) => item.slug === slug);
      const facetValue = attribute?.values.find((item) => item.value === rawValue);
      const valueLabel =
        facetValue?.label ??
        (rawValue === "true" ? "دارد" : rawValue === "false" ? "ندارد" : rawValue);
      chips.push({
        key: `spec-${slug}`,
        label: `${attribute?.name ?? slug}: ${valueLabel}`,
        onRemove: () => removeSpec(slug),
      });
    }
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, lockedSlug, categories, initialFilters.brands, initialFilters.attributes]);

  const totalPages = Math.max(
    1,
    Math.ceil(initialResults.total / Math.max(1, initialResults.page_size)),
  );
  const currentPage = Math.min(Math.max(1, initialResults.page), totalPages);
  const pageWindow = getPageWindow(currentPage, totalPages);
  const priceBoundsHint =
    initialFilters.max_price_toman > 0
      ? `بازه موجود: ${formatToman(initialFilters.min_price_toman)} تا ${formatToman(
          initialFilters.max_price_toman,
        )}`
      : undefined;

  const renderFilterPanel = (idPrefix: string) => (
    <div className="space-y-5">
      {/* Refine within results */}
      <div>
        <label
          htmlFor={`${idPrefix}-search`}
          className="mb-2 block text-[12px] font-extrabold text-slate-800"
        >
          جست‌وجو در نتایج
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id={`${idPrefix}-search`}
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="نام محصول، برند یا مدل..."
            dir="auto"
            className="h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50/70 pr-9 pl-3 text-[12px] font-medium text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 hover:bg-white focus:border-blue-500/60 focus:bg-white focus:shadow-[0_0_0_4px_rgba(37,99,235,0.1)] focus:outline-none"
          />
        </div>
      </div>

      {/* In-stock switch */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3">
        <span className="text-[12px] font-bold text-slate-700">فقط کالاهای موجود</span>
        <button
          type="button"
          role="switch"
          aria-checked={query.inStockOnly}
          aria-label="فقط کالاهای موجود"
          onClick={() => updateQuery({ inStockOnly: !query.inStockOnly, page: 1 })}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
            query.inStockOnly ? "bg-blue-600" : "bg-slate-300",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute right-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200",
              query.inStockOnly && "-translate-x-5",
            )}
          />
        </button>
      </div>

      {/* Category switcher (storefront page only) */}
      {!lockedCategory && categories.length > 0 ? (
        <FilterSection
          title="دسته‌بندی‌ها"
          hint={`${formatPersianNumber(categories.length)} دسته فعال`}
        >
          <div className="-mx-1.5 space-y-0.5">
            <FilterCheckbox
              checked={!query.category}
              label="همه دسته‌بندی‌ها"
              onChange={() => selectCategory("")}
            />
            {categories.map((category) => (
              <FilterCheckbox
                key={category.id}
                checked={query.category === category.slug}
                label={category.name}
                count={category.product_count}
                onChange={() => selectCategory(category.slug)}
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      {/* Price range in Toman */}
      <FilterSection title="بازه قیمت (تومان)" hint={priceBoundsHint}>
        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active = query.minPrice === preset.min && query.maxPrice === preset.max;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  updateQuery({
                    minPrice: active ? null : preset.min,
                    maxPrice: active ? null : preset.max,
                    page: 1,
                  })
                }
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition-all duration-200",
                  active
                    ? "border-blue-500/50 bg-blue-50 text-blue-700"
                    : "border-slate-200/90 bg-white text-slate-600 hover:border-blue-400/50 hover:text-blue-700",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handlePriceSubmit} className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor={`${idPrefix}-min-price`}
                className="mb-1 block text-[10px] font-semibold text-slate-400"
              >
                حداقل
              </label>
              <input
                id={`${idPrefix}-min-price`}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={minInput ? formatPersianNumber(Number(minInput)) : ""}
                onChange={(event) =>
                  setMinInput(toEnglishDigits(event.target.value).replace(/[^\d]/g, ""))
                }
                placeholder="۰"
                className="h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 text-right text-[12px] font-bold text-slate-900 tabular-nums placeholder:font-medium placeholder:text-slate-300 transition-all focus:border-blue-500/60 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-max-price`}
                className="mb-1 block text-[10px] font-semibold text-slate-400"
              >
                حداکثر
              </label>
              <input
                id={`${idPrefix}-max-price`}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={maxInput ? formatPersianNumber(Number(maxInput)) : ""}
                onChange={(event) =>
                  setMaxInput(toEnglishDigits(event.target.value).replace(/[^\d]/g, ""))
                }
                placeholder="۰"
                className="h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 text-right text-[12px] font-bold text-slate-900 tabular-nums placeholder:font-medium placeholder:text-slate-300 transition-all focus:border-blue-500/60 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="h-9 w-full rounded-xl text-[11.5px]"
          >
            اعمال بازه قیمت
          </Button>
        </form>
      </FilterSection>

      {/* Brand facets */}
      {initialFilters.brands.length > 0 ? (
        <FilterSection
          title="برند"
          hint={`${formatPersianNumber(initialFilters.brands.length)} برند موجود`}
        >
          <div className="-mx-1.5 max-h-56 space-y-0.5 overflow-y-auto pl-1">
            {initialFilters.brands.map((brand) => {
              const facetCount = initialResults.facets?.brand_slug?.[brand.slug];
              return (
                <FilterCheckbox
                  key={brand.id}
                  checked={query.brands.includes(brand.slug)}
                  label={brand.name}
                  count={typeof facetCount === "number" ? facetCount : brand.product_count}
                  onChange={() => toggleBrand(brand.slug)}
                />
              );
            })}
          </div>
        </FilterSection>
      ) : null}

      {/* Dynamic category-specific spec facets */}
      {specAttributes.map((attribute, index) => {
        const selectedValue = query.specs[attribute.slug];
        return (
          <FilterSection
            key={`${attribute.slug}-${index}`}
            title={attribute.name}
            hint={attribute.unit ? `بر حسب ${attribute.unit}` : undefined}
            defaultOpen={index < 3 || Boolean(selectedValue)}
          >
            <div className="-mx-1.5 max-h-56 space-y-0.5 overflow-y-auto pl-1">
              {attribute.values.map((value, valueIndex) => {
                const facetCount =
                  initialResults.facets?.[`spec_${attribute.slug}`]?.[value.value];
                return (
                  <FilterCheckbox
                    key={`${attribute.slug}-${value.value}-${valueIndex}`}
                    checked={selectedValue === value.value}
                    label={value.label || value.value}
                    count={typeof facetCount === "number" ? facetCount : value.count}
                    onChange={() => toggleSpec(attribute.slug, value.value)}
                  />
                );
              })}
            </div>
          </FilterSection>
        );
      })}
    </div>
  );

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-7">
        {/* Desktop sticky filter sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-[88px] max-h-[calc(100vh-6.5rem)] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_22px_50px_-40px_rgba(15,23,42,0.4)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[13px] font-extrabold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                فیلترهای هوشمند
              </span>
              {activeCount > 0 ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[10.5px] font-bold text-blue-700 transition-colors hover:text-blue-800"
                >
                  پاک کردن
                </button>
              ) : null}
            </div>
            {renderFilterPanel("catalog-sidebar")}
          </div>
        </aside>

        {/* Results column */}
        <div ref={resultsTopRef} className="scroll-mt-24 lg:col-span-9">
          <div className="mb-5 flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[12px] font-bold text-slate-700 shadow-sm transition-colors hover:border-blue-400/50 hover:text-blue-700 lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  فیلترها
                  {activeCount > 0 ? (
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-extrabold text-white tabular-nums">
                      {formatPersianNumber(activeCount)}
                    </span>
                  ) : null}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12.5px] font-extrabold text-slate-900">
                    {initialResults.total > 0
                      ? `${formatPersianNumber(initialResults.total)} محصول`
                      : "بدون محصول"}
                  </span>
                  {query.q.trim() ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-2.5 py-1 text-[10.5px] font-bold text-blue-700">
                      نتایج «{query.q.trim()}»
                      <button
                        type="button"
                        onClick={() => updateQuery({ q: "", page: 1 })}
                        aria-label="حذف جست‌وجو"
                        className="rounded-full p-0.5 transition-colors hover:bg-blue-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ) : null}
                  {isPending ? (
                    <span className="text-[10.5px] font-semibold text-slate-400">
                      در حال به‌روزرسانی…
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Sort bar */}
              <div
                role="tablist"
                aria-label="مرتب‌سازی محصولات"
                className="no-scrollbar flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-slate-200/80 bg-white/85 p-1 shadow-[0_10px_28px_-24px_rgba(15,23,42,0.35)]"
              >
                {CATALOG_SORT_OPTIONS.map((option) => {
                  const active = query.sort === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => updateQuery({ sort: option.value as CatalogSort, page: 1 })}
                      className={cn(
                        "relative shrink-0 rounded-full px-3.5 py-2 text-[11.5px] font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40",
                        active ? "text-white" : "text-slate-600 hover:text-slate-950",
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="catalogActiveSort"
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-slate-900 shadow-[0_8px_18px_-10px_rgba(15,23,42,0.8)]"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      ) : null}
                      <span className="relative z-10">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active filter chips */}
            {activeChips.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white/70 px-3 py-2.5">
                {activeChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 py-1 pl-1.5 pr-2.5 text-[10.5px] font-bold text-blue-800"
                  >
                    <span className="max-w-[220px] truncate">{chip.label}</span>
                    <button
                      type="button"
                      onClick={chip.onRemove}
                      aria-label={`حذف فیلتر ${chip.label}`}
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white/80 text-blue-700 transition-colors hover:bg-blue-600 hover:text-white"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mr-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  پاک کردن همه فیلترها
                </button>
              </div>
            ) : null}
          </div>

          {isPending ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200/80 bg-white p-2.5"
                >
                  <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                  <div className="space-y-2.5 px-1.5 pb-1 pt-4">
                    <Skeleton className="h-4 w-4/5 rounded-md" />
                    <Skeleton className="h-3 w-1/2 rounded-md" />
                    <Skeleton className="h-3 w-2/3 rounded-md" />
                    <div className="flex items-center justify-between pt-2">
                      <Skeleton className="h-5 w-24 rounded-md" />
                      <Skeleton className="h-10 w-28 rounded-xl" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : initialResults.items.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {initialResults.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
                <Layers className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-[15px] font-extrabold text-slate-900">
                محصولی با این فیلترها پیدا نشد
              </h3>
              <p className="mx-auto mt-2 max-w-md text-[12px] leading-7 text-slate-500">
                برخی فیلترها را حذف کنید یا عبارت جست‌وجو را تغییر دهید تا گزینه‌های بیشتری از
                انبار رایا جور ببینید.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={resetFilters}
                className="mt-5 rounded-xl"
              >
                <RotateCcw className="h-4 w-4" />
                پاک کردن فیلترها
              </Button>
            </div>
          )}

          {/* Pagination */}
          {!isPending && initialResults.items.length > 0 && totalPages > 1 ? (
            <nav
              aria-label="صفحه‌بندی محصولات"
              className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_16px_40px_-36px_rgba(15,23,42,0.4)] sm:flex-row"
            >
              <span className="text-[11.5px] font-semibold text-slate-500 tabular-nums">
                صفحه {formatPersianNumber(currentPage)} از {formatPersianNumber(totalPages)}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  aria-label="صفحه قبلی"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-[11.5px] font-bold text-slate-600 transition-colors hover:border-blue-400/50 hover:text-blue-700 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                  قبلی
                </button>

                {pageWindow.map((page, index) => {
                  const previous = pageWindow[index - 1];
                  const showEllipsis = previous !== undefined && page - previous > 1;
                  return (
                    <span key={page} className="inline-flex items-center gap-1.5">
                      {showEllipsis ? (
                        <span className="px-1 text-[11px] text-slate-400">…</span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => goToPage(page)}
                        aria-current={page === currentPage ? "page" : undefined}
                        className={cn(
                          "inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-xl border px-2.5 text-[12px] font-extrabold tabular-nums transition-all duration-150",
                          page === currentPage
                            ? "border-blue-600 bg-blue-600 text-white shadow-[0_8px_18px_-10px_rgba(37,99,235,0.75)]"
                            : "border-slate-200/90 bg-white text-slate-600 hover:border-blue-400/50 hover:text-blue-700",
                        )}
                      >
                        {formatPersianNumber(page)}
                      </button>
                    </span>
                  );
                })}

                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  aria-label="صفحه بعدی"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-[11.5px] font-bold text-slate-600 transition-colors hover:border-blue-400/50 hover:text-blue-700 disabled:pointer-events-none disabled:opacity-40"
                >
                  بعدی
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              </div>
            </nav>
          ) : null}
        </div>
      </div>

      {/* Mobile RTL filter drawer */}
      <AnimatePresence>
        {drawerOpen ? (
          <>
            <motion.div
              key="catalog-filter-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-[70] bg-slate-950/35 backdrop-blur-[2px] lg:hidden"
            />
            <motion.aside
              key="catalog-filter-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              role="dialog"
              aria-modal="true"
              aria-label="فیلتر محصولات"
              className="fixed inset-y-0 right-0 z-[80] flex w-[88vw] max-w-sm flex-col border-l border-slate-200/80 bg-white shadow-2xl lg:hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <span className="flex items-center gap-2 text-[14px] font-extrabold text-slate-900">
                  <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                  فیلترهای هوشمند
                  {activeCount > 0 ? (
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-extrabold text-white tabular-nums">
                      {formatPersianNumber(activeCount)}
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="بستن فیلترها"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                {renderFilterPanel("catalog-drawer")}
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 p-4">
                {activeCount > 0 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={resetFilters}
                    className="shrink-0 rounded-xl px-3.5"
                  >
                    <RotateCcw className="h-4 w-4" />
                    پاک کردن
                  </Button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    className: "flex-1 rounded-xl",
                  })}
                >
                  مشاهده {formatPersianNumber(initialResults.total)} محصول
                </button>
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}
