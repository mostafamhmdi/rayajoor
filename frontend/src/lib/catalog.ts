import type { SearchProductsParams } from "./api";

export type CatalogSort = "featured" | "newest" | "price_asc" | "price_desc";

export const CATALOG_PAGE_SIZE = 12;

export const CATALOG_SORT_OPTIONS: ReadonlyArray<{ value: CatalogSort; label: string }> = [
  { value: "featured", label: "منتخب رایا جور" },
  { value: "newest", label: "جدیدترین" },
  { value: "price_asc", label: "ارزان‌ترین" },
  { value: "price_desc", label: "گران‌ترین" },
];

export interface CatalogQueryState {
  q: string;
  category: string;
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  sort: CatalogSort;
  page: number;
  specs: Record<string, string>;
}

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

const VALID_SORTS = new Set<CatalogSort>([
  "featured",
  "newest",
  "price_asc",
  "price_desc",
]);

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return (value[0] ?? "").trim();
  return (value ?? "").trim();
}

function parsePrice(value: string): number | null {
  const cleaned = value.replace(/[^\d]/g, "");
  if (!cleaned) return null;
  const numeric = Number(cleaned);
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return Math.round(numeric);
}

export function emptyCatalogQuery(): CatalogQueryState {
  return {
    q: "",
    category: "",
    brands: [],
    minPrice: null,
    maxPrice: null,
    inStockOnly: false,
    sort: "featured",
    page: 1,
    specs: {},
  };
}

export interface ParseCatalogQueryOptions {
  lockedCategorySlug?: string | null;
}

export function parseCatalogQuery(
  input: SearchParamsRecord | URLSearchParams,
  options: ParseCatalogQueryOptions = {},
): CatalogQueryState {
  const get = (key: string): string => {
    if (input instanceof URLSearchParams) return (input.get(key) ?? "").trim();
    return firstValue(input[key]);
  };
  const getAll = (key: string): string[] => {
    if (input instanceof URLSearchParams) return input.getAll(key);
    const value = input[key];
    if (Array.isArray(value)) return value;
    return value ? [value] : [];
  };
  const keys: string[] = [];
  if (input instanceof URLSearchParams) {
    input.forEach((_value, key) => {
      if (!keys.includes(key)) keys.push(key);
    });
  } else {
    keys.push(...Object.keys(input));
  }

  const brands: string[] = [];
  for (const raw of getAll("brand")) {
    for (const item of raw.split(",")) {
      const slug = item.trim();
      if (slug && !brands.includes(slug)) brands.push(slug);
    }
  }

  const specs: Record<string, string> = {};
  for (const key of keys) {
    if (!key.startsWith("spec_")) continue;
    const slug = key.slice("spec_".length).trim();
    const value = get(key);
    if (slug && value) specs[slug] = value;
  }

  const rawSort = get("sort");
  const sort: CatalogSort = VALID_SORTS.has(rawSort as CatalogSort)
    ? (rawSort as CatalogSort)
    : "featured";

  const rawPage = Number(get("page"));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const inStockRaw = (get("in_stock") || get("in_stock_only")).toLowerCase();
  const inStockOnly = inStockRaw === "1" || inStockRaw === "true" || inStockRaw === "on";

  const lockedCategory = (options.lockedCategorySlug ?? "").trim();

  return {
    q: get("q"),
    category: lockedCategory || get("category"),
    brands,
    minPrice: parsePrice(get("min_price")),
    maxPrice: parsePrice(get("max_price")),
    inStockOnly,
    sort,
    page,
    specs,
  };
}

export interface SerializeCatalogQueryOptions {
  lockedCategorySlug?: string | null;
}

export function serializeCatalogQuery(
  state: CatalogQueryState,
  options: SerializeCatalogQueryOptions = {},
): string {
  const params = new URLSearchParams();
  const lockedCategory = (options.lockedCategorySlug ?? "").trim();

  if (state.q.trim()) params.set("q", state.q.trim());
  if (!lockedCategory && state.category.trim()) params.set("category", state.category.trim());
  if (state.brands.length > 0) params.set("brand", state.brands.join(","));
  if (state.minPrice !== null && Number.isFinite(state.minPrice)) {
    params.set("min_price", String(Math.max(0, Math.round(state.minPrice))));
  }
  if (state.maxPrice !== null && Number.isFinite(state.maxPrice)) {
    params.set("max_price", String(Math.max(0, Math.round(state.maxPrice))));
  }
  if (state.inStockOnly) params.set("in_stock", "1");
  if (state.sort !== "featured") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(Math.floor(state.page)));
  for (const slug of Object.keys(state.specs).sort()) {
    const value = state.specs[slug];
    if (slug && value) params.set(`spec_${slug}`, value);
  }

  return params.toString();
}

export function catalogStateToSearchParams(
  state: CatalogQueryState,
  options: SerializeCatalogQueryOptions = {},
): SearchProductsParams {
  const lockedCategory = (options.lockedCategorySlug ?? "").trim();
  const category = lockedCategory || state.category.trim();

  return {
    q: state.q.trim() || undefined,
    category: category || undefined,
    brand: state.brands.length > 0 ? state.brands : undefined,
    min_price: state.minPrice !== null ? Math.max(0, Math.round(state.minPrice)) : undefined,
    max_price: state.maxPrice !== null ? Math.max(0, Math.round(state.maxPrice)) : undefined,
    in_stock_only: state.inStockOnly || undefined,
    sort: state.sort,
    page: Math.max(1, Math.floor(state.page)),
    page_size: CATALOG_PAGE_SIZE,
    specs: Object.keys(state.specs).length > 0 ? state.specs : undefined,
  };
}

export function countActiveCatalogFilters(
  state: CatalogQueryState,
  options: SerializeCatalogQueryOptions = {},
): number {
  const lockedCategory = (options.lockedCategorySlug ?? "").trim();
  let count = 0;
  if (state.q.trim()) count += 1;
  if (!lockedCategory && state.category.trim()) count += 1;
  count += state.brands.length;
  if (state.minPrice !== null) count += 1;
  if (state.maxPrice !== null) count += 1;
  if (state.inStockOnly) count += 1;
  count += Object.keys(state.specs).filter((slug) => Boolean(state.specs[slug])).length;
  return count;
}
