/**
 * Shared fetch wrapper for the Raya Joor frontend.
 *
 * Server Components reach the backend through the Docker-internal URL
 * (INTERNAL_API_URL), while browser code uses the public URL
 * (NEXT_PUBLIC_API_URL).
 */

import type {
  AdvisorOptions,
  AdvisorRecommendResponse,
  AdvisorRequest,
  BestOfLandingDetail,
  BestOfSummary,
  BlogCategory,
  BlogPostDetail,
  Cart,
  Category,
  CompareResponse,
  FiltersResponse,
  PaginatedBlogPosts,
  ProductCard,
  ProductDetail,
  SearchResponse,
  SitemapData,
  TestCheckoutRequest,
  TestCheckoutResponse,
} from "./types";
import { dispatchCartUpdated } from "./cart-events";
import { CART_SESSION_STORAGE_KEY } from "./utils";

const SERVER_API_URL = process.env.INTERNAL_API_URL ?? "http://backend:8000";
const BROWSER_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function getApiBaseUrl(): string {
  return typeof window === "undefined" ? SERVER_API_URL : BROWSER_API_URL;
}

export class ApiError extends Error {
  readonly status: number;
  /** Human-readable backend error detail (falls back to the message). */
  readonly detail: string;

  constructor(message: string, status: number, detail?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail ?? message;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body" | "cache"> {
  body?: unknown;
  /** Passed straight to fetch; defaults to "no-store" for fresh data. */
  cache?: RequestCache;
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, cache = "no-store", headers, ...init } = options;
  const baseUrl = getApiBaseUrl().replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  if (body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${normalizedPath}`, {
      ...init,
      cache,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(`Could not reach the Raya Joor API at ${baseUrl}${normalizedPath}.`, 0);
  }

  if (!response.ok) {
    let detail = `${response.status} ${response.statusText}`.trim();
    try {
      const rawBody = await response.text();
      if (rawBody) {
        try {
          const payload = JSON.parse(rawBody) as {
            detail?: unknown;
            message?: unknown;
            error?: unknown;
          };
          const candidate = payload?.detail ?? payload?.message ?? payload?.error;
          if (typeof candidate === "string" && candidate.trim()) {
            detail = candidate.trim();
          } else if (Array.isArray(candidate)) {
            const parts = candidate
              .map((item) => {
                if (typeof item === "string") return item;
                if (item && typeof item === "object" && "msg" in item) {
                  return String((item as { msg?: unknown }).msg ?? "");
                }
                return "";
              })
              .filter((part) => part.trim().length > 0);
            if (parts.length > 0) detail = parts.join(" ");
          } else if (
            candidate &&
            typeof candidate === "object" &&
            "msg" in candidate
          ) {
            detail = String((candidate as { msg?: unknown }).msg ?? detail);
          }
        } catch {
          const trimmed = rawBody.trim();
          if (trimmed && trimmed.length <= 300 && !trimmed.startsWith("<")) {
            detail = trimmed;
          }
        }
      }
    } catch {
      // Response body could not be read; keep the HTTP status text.
    }
    throw new ApiError(detail, response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Typed, SSR-safe storefront helpers                                         */
/* -------------------------------------------------------------------------- */

async function safeGet<T>(path: string, fallback: T): Promise<T> {
  try {
    return await apiFetch<T>(path);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[rayajoor/api] ${path} unavailable; using fallback. ${reason}`);
    }
    return fallback;
  }
}

function emptySearchResponse(): SearchResponse {
  return {
    items: [],
    total: 0,
    page: 1,
    page_size: 12,
    facets: {},
    engine: "postgres_fallback",
  };
}

function emptyFiltersResponse(categorySlug?: string): FiltersResponse {
  return {
    category_slug: categorySlug ?? null,
    category_name: null,
    brands: [],
    min_price_toman: 0,
    max_price_toman: 0,
    attributes: [],
  };
}

export async function getCategories(): Promise<Category[]> {
  return safeGet<Category[]>("/api/catalog/categories", []);
}

/**
 * Fetches storefront cards ordered featured-first by the backend (the
 * `/api/catalog/products` endpoint sorts `is_featured`, then newest).
 */
export async function getFeaturedProducts(limit = 24): Promise<ProductCard[]> {
  const safeLimit = Math.min(48, Math.max(1, Math.round(limit)));
  return safeGet<ProductCard[]>(`/api/catalog/products?limit=${safeLimit}`, []);
}

export async function getCatalogFilters(categorySlug?: string): Promise<FiltersResponse> {
  const slug = categorySlug?.trim();
  const query = slug ? `?category=${encodeURIComponent(slug)}` : "";
  return safeGet<FiltersResponse>(
    `/api/catalog/filters${query}`,
    emptyFiltersResponse(slug || undefined),
  );
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  const normalized = slug?.trim();
  if (!normalized) return null;
  try {
    return await apiFetch<ProductDetail>(
      `/api/catalog/products/${encodeURIComponent(normalized)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    if (process.env.NODE_ENV !== "production") {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[rayajoor/api] product "${normalized}" unavailable: ${reason}`);
    }
    return null;
  }
}

export interface SearchProductsParams {
  q?: string;
  category?: string;
  brand?: string | string[];
  min_price?: number;
  max_price?: number;
  in_stock_only?: boolean;
  sort?: "featured" | "newest" | "price_asc" | "price_desc";
  page?: number;
  page_size?: number;
  specs?: Record<string, string>;
}

export interface SearchProductsRequestOptions {
  signal?: AbortSignal;
}

export async function searchProducts(
  params: SearchProductsParams = {},
  options: SearchProductsRequestOptions = {},
): Promise<SearchResponse> {
  const searchParams = new URLSearchParams();
  if (params.q?.trim()) searchParams.set("q", params.q.trim());
  if (params.category?.trim()) searchParams.set("category", params.category.trim());
  if (Array.isArray(params.brand)) {
    const brands = params.brand.map((item) => item.trim()).filter(Boolean);
    if (brands.length) searchParams.set("brand", brands.join(","));
  } else if (params.brand?.trim()) {
    searchParams.set("brand", params.brand.trim());
  }
  if (typeof params.min_price === "number" && Number.isFinite(params.min_price)) {
    searchParams.set("min_price", String(params.min_price));
  }
  if (typeof params.max_price === "number" && Number.isFinite(params.max_price)) {
    searchParams.set("max_price", String(params.max_price));
  }
  if (params.in_stock_only) searchParams.set("in_stock_only", "true");
  if (params.sort) searchParams.set("sort", params.sort);
  if (typeof params.page === "number") searchParams.set("page", String(params.page));
  if (typeof params.page_size === "number") {
    searchParams.set("page_size", String(params.page_size));
  }
  if (params.specs) {
    for (const slug of Object.keys(params.specs)) {
      const value = params.specs[slug];
      if (slug && value) {
        searchParams.set(`spec_${slug}`, String(value));
      }
    }
  }
  const query = searchParams.toString();
  try {
    return await apiFetch<SearchResponse>(
      `/api/catalog/search${query ? `?${query}` : ""}`,
      { signal: options.signal },
    );
  } catch {
    return emptySearchResponse();
  }
}

/* -------------------------------------------------------------------------- */
/* Compare                                                                    */
/* -------------------------------------------------------------------------- */

export async function getCompareProducts(slugs: string[]): Promise<CompareResponse> {
  const normalized: string[] = [];
  for (const raw of slugs ?? []) {
    const slug = String(raw ?? "").trim();
    if (slug && !normalized.includes(slug)) normalized.push(slug);
    if (normalized.length >= 4) break;
  }
  if (normalized.length === 0) {
    return { products: [], spec_groups: [] };
  }
  const params = new URLSearchParams();
  params.set("slugs", normalized.join(","));
  return apiFetch<CompareResponse>(`/api/catalog/compare?${params.toString()}`);
}

/* -------------------------------------------------------------------------- */
/* Buying advisor                                                             */
/* -------------------------------------------------------------------------- */

export async function getAdvisorOptions(): Promise<AdvisorOptions> {
  return safeGet<AdvisorOptions>("/api/advisor/options", {
    categories: [],
    usages: [],
  });
}

export async function getAdvisorRecommendations(
  payload: AdvisorRequest,
): Promise<AdvisorRecommendResponse> {
  return apiFetch<AdvisorRecommendResponse>("/api/advisor/recommend", {
    method: "POST",
    body: payload,
  });
}

/* -------------------------------------------------------------------------- */
/* Cart & test checkout                                                       */
/* -------------------------------------------------------------------------- */

function generateCartSessionKey(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `rj-${crypto.randomUUID()}`;
    }
  } catch {
    // Fall through to a timestamp-based key.
  }
  return `rj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Returns the persisted cart session without creating one (safe for hydration). */
export function readCartSessionKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const existing = window.localStorage.getItem(CART_SESSION_STORAGE_KEY);
    if (existing && existing.trim()) return existing.trim();
  } catch {
    // Storage unavailable.
  }
  return null;
}

export function getOrCreateCartSession(): string {
  if (typeof window === "undefined") return generateCartSessionKey();
  const existing = readCartSessionKey();
  if (existing) return existing;
  const created = generateCartSessionKey();
  try {
    window.localStorage.setItem(CART_SESSION_STORAGE_KEY, created);
  } catch {
    // Ignore storage write failures.
  }
  return created;
}

function cartSessionHeaders(): Record<string, string> {
  const sessionKey = readCartSessionKey();
  return sessionKey ? { "X-Cart-Session": sessionKey } : {};
}

function syncCartUpdate(cart: Cart, fallbackSessionKey?: string): void {
  dispatchCartUpdated({
    itemsCount: Math.max(0, Math.round(Number(cart?.items_count ?? 0))),
    subtotalToman: Math.max(0, Number(cart?.subtotal_toman ?? 0)),
    sessionKey: cart?.session_key || fallbackSessionKey || undefined,
    cart,
  });
}

/** Fetches the current server-side cart; persists any new session_key returned. */
export async function getCartApi(): Promise<Cart> {
  const cart = await apiFetch<Cart>("/api/commerce/cart", {
    method: "GET",
    headers: cartSessionHeaders(),
  });
  syncCartUpdate(cart);
  return cart;
}

/**
 * Adds a variant to the server-side cart using the persisted `X-Cart-Session`
 * header, persists the live count for the header badge, and dispatches
 * `rayajoor:cart-updated` with `{ itemsCount, cart }` for instant UI feedback.
 */
export async function addToCartApi(variantId: number, quantity = 1): Promise<Cart> {
  const sessionKey = getOrCreateCartSession();
  const safeQuantity = Math.max(1, Math.floor(quantity));
  const cart = await apiFetch<Cart>("/api/commerce/cart/items", {
    method: "POST",
    body: { variant_id: variantId, quantity: safeQuantity },
    headers: {
      "X-Cart-Session": sessionKey,
    },
  });
  syncCartUpdate(cart, sessionKey);
  return cart;
}

export async function updateCartItemApi(itemId: number, quantity: number): Promise<Cart> {
  const sessionKey = getOrCreateCartSession();
  const safeQuantity = Math.max(0, Math.floor(Number(quantity) || 0));
  const cart = await apiFetch<Cart>(`/api/commerce/cart/items/${itemId}`, {
    method: "PATCH",
    body: { quantity: safeQuantity },
    headers: {
      "X-Cart-Session": sessionKey,
    },
  });
  syncCartUpdate(cart, sessionKey);
  return cart;
}

export async function removeCartItemApi(itemId: number): Promise<Cart> {
  const sessionKey = getOrCreateCartSession();
  const cart = await apiFetch<Cart>(`/api/commerce/cart/items/${itemId}`, {
    method: "DELETE",
    headers: {
      "X-Cart-Session": sessionKey,
    },
  });
  syncCartUpdate(cart, sessionKey);
  return cart;
}

/**
 * Submits a Phase-1 test pre-order, resets the live cart badge to zero and
 * keeps the same guest session key for subsequent browsing.
 */
export async function submitTestCheckoutApi(
  payload: TestCheckoutRequest,
): Promise<TestCheckoutResponse> {
  const sessionKey = getOrCreateCartSession();
  const result = await apiFetch<TestCheckoutResponse>(
    "/api/commerce/orders/test-checkout",
    {
      method: "POST",
      body: payload,
      headers: {
        "X-Cart-Session": sessionKey,
      },
    },
  );
  const resolvedSession = result?.session_key || sessionKey;
  dispatchCartUpdated({
    itemsCount: 0,
    subtotalToman: 0,
    sessionKey: resolvedSession,
    cart: {
      session_key: resolvedSession,
      items: [],
      items_count: 0,
      subtotal_toman: 0,
    },
  });
  return result;
}

/* -------------------------------------------------------------------------- */
/* Sitemap                                                                    */
/* -------------------------------------------------------------------------- */

export async function getSitemapData(): Promise<SitemapData> {
  return safeGet<SitemapData>("/api/sitemap-data", {
    categories: [],
    products: [],
    best_of_landings: [],
    blog_posts: [],
  });
}

/* -------------------------------------------------------------------------- */
/* Editorial                                                                  */
/* -------------------------------------------------------------------------- */

export async function getBestOfList(categorySlug?: string): Promise<BestOfSummary[]> {
  const params = new URLSearchParams();
  if (categorySlug?.trim()) params.set("category", categorySlug.trim());
  const query = params.toString();
  return safeGet<BestOfSummary[]>(
    `/api/editorial/best-of${query ? `?${query}` : ""}`,
    [],
  );
}

export async function getBestOfDetail(slug: string): Promise<BestOfLandingDetail | null> {
  const normalized = slug?.trim();
  if (!normalized) return null;
  try {
    return await apiFetch<BestOfLandingDetail>(
      `/api/editorial/best-of/${encodeURIComponent(normalized)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    if (process.env.NODE_ENV !== "production") {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[rayajoor/api] best-of "${normalized}" unavailable: ${reason}`);
    }
    return null;
  }
}

export async function getBlogCategories(): Promise<BlogCategory[]> {
  return safeGet<BlogCategory[]>("/api/editorial/blog/categories", []);
}

export interface BlogPostsParams {
  category?: string;
  page?: number;
  page_size?: number;
}

export async function getBlogPosts(
  params: BlogPostsParams = {},
): Promise<PaginatedBlogPosts> {
  const searchParams = new URLSearchParams();
  if (params.category?.trim()) searchParams.set("category", params.category.trim());
  if (typeof params.page === "number") searchParams.set("page", String(params.page));
  if (typeof params.page_size === "number") {
    searchParams.set("page_size", String(params.page_size));
  }
  const query = searchParams.toString();
  return safeGet<PaginatedBlogPosts>(
    `/api/editorial/blog/posts${query ? `?${query}` : ""}`,
    {
      items: [],
      total: 0,
      page: params.page ?? 1,
      page_size: params.page_size ?? 9,
      total_pages: 0,
    },
  );
}

export async function getBlogPostDetail(slug: string): Promise<BlogPostDetail | null> {
  const normalized = slug?.trim();
  if (!normalized) return null;
  try {
    return await apiFetch<BlogPostDetail>(
      `/api/editorial/blog/posts/${encodeURIComponent(normalized)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    if (process.env.NODE_ENV !== "production") {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[rayajoor/api] blog post "${normalized}" unavailable: ${reason}`);
    }
    return null;
  }
}
