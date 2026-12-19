import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const COMPARE_STORAGE_KEY = "rayajoor_compare";
export const COMPARE_EVENT = "rayajoor:compare-updated";
export const CART_STORAGE_KEY = "rayajoor_cart";
export const CART_SESSION_STORAGE_KEY = "rayajoor_cart_session";
export const CART_COUNT_STORAGE_KEY = "rayajoor_cart_count";
export const CART_EVENT = "rayajoor:cart-updated";
export const FOCUS_SEARCH_EVENT = "rayajoor:focus-search";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const THOUSANDS_SEPARATOR = "٬";
const DEFAULT_PUBLIC_API_URL = "http://localhost:8000";

function getPublicApiBaseUrl(): string {
  const configured = (
    process.env.NEXT_PUBLIC_API_URL || DEFAULT_PUBLIC_API_URL
  )
    .trim()
    .replace(/\/+$/, "");

  try {
    const parsed = new URL(configured);
    // Never hand the browser a Docker-internal hostname.
    if (parsed.hostname.toLowerCase() === "backend") {
      const browserHost =
        typeof window !== "undefined" && window.location.hostname
          ? window.location.hostname
          : "localhost";
      return `${parsed.protocol}//${browserHost}${parsed.port ? `:${parsed.port}` : ""}`;
    }
  } catch {
    // Relative or non-standard configured value; use as-is.
  }

  return configured || DEFAULT_PUBLIC_API_URL;
}

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

export function toEnglishDigits(value: string | number): string {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
}

export function parseTomanInput(value: string | null | undefined): number | null {
  if (!value) return null;
  const digits = toEnglishDigits(value).replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatPersianNumber(
  value: number | string | null | undefined,
): string {
  if (value === null || value === undefined || value === "") {
    return "۰";
  }
  const numeric = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  if (!Number.isFinite(numeric)) {
    return toPersianDigits(String(value));
  }
  const isNegative = numeric < 0;
  const absolute = Math.abs(numeric);
  const fixed = Number.isInteger(absolute)
    ? String(Math.trunc(absolute))
    : absolute.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  const [integerPart, fractionPart] = fixed.split(".");
  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR);
  const withFraction = fractionPart
    ? `${grouped}${toPersianDigits(".")}${toPersianDigits(fractionPart)}`
    : grouped;
  return `${isNegative ? "−" : ""}${toPersianDigits(withFraction)}`;
}

/**
 * Formats an integer Toman amount with Persian digits, thousands separators and
 * the «تومان» currency label. Example: 42500000 -> «۴۲٬۵۰۰٬۰۰۰ تومان».
 */
export function formatToman(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) {
    return `۰ تومان`;
  }
  const rounded = Math.round(Number(amount));
  return `${formatPersianNumber(rounded)} تومان`;
}

export function calcDiscountPercent(
  price: number | null | undefined,
  compareAt: number | null | undefined,
): number {
  const current = Number(price ?? 0);
  const previous = Number(compareAt ?? 0);
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return 0;
  if (previous <= 0 || current <= 0 || previous <= current) return 0;
  return Math.round(((previous - current) / previous) * 100);
}

/* -------------------------------------------------------------------------- */
/* Spec formatting (boolean-safe compact chips + full values)                 */
/* -------------------------------------------------------------------------- */

export interface SpecLike {
  name?: string;
  value?: string | boolean | number | null;
  unit?: string | null;
  data_type?: string | null;
}

const POSITIVE_BOOLEAN_TOKENS = new Set(["دارد", "بله", "true", "yes", "فعال"]);
const NEGATIVE_BOOLEAN_TOKENS = new Set(["ندارد", "خیر", "false", "no", "غیرفعال"]);

export function getBooleanSpecState(spec: SpecLike): "positive" | "negative" | null {
  const isBooleanType =
    spec.data_type === "boolean" ||
    typeof spec.value === "boolean" ||
    String(spec.data_type ?? "").toLowerCase() === "bool";

  if (spec.value === true) return "positive";
  if (spec.value === false) return "negative";

  const raw = toPersianDigits(String(spec.value ?? "").trim()).toLowerCase();
  if (!raw) return null;
  if (POSITIVE_BOOLEAN_TOKENS.has(raw)) return "positive";
  if (NEGATIVE_BOOLEAN_TOKENS.has(raw)) return "negative";
  if (isBooleanType) {
    if (raw === "1" || raw === "۱") return "positive";
    if (raw === "0" || raw === "۰") return "negative";
  }
  return null;
}

/**
 * Compact chip text for product cards / spotlights.
 * - Positive booleans become the attribute name (e.g. «چاپ دورو»).
 * - Negative booleans are omitted (`null`).
 * - Other values get their unit appended when not already present.
 */
export function formatSpecChip(spec: SpecLike | null | undefined): string | null {
  if (!spec) return null;
  const rawName = (spec.name ?? "").trim();
  const boolState = getBooleanSpecState(spec);
  if (boolState === "positive") return rawName || null;
  if (boolState === "negative") return null;

  const rawValue = toPersianDigits(String(spec.value ?? "").trim());
  if (!rawValue) return null;
  const rawUnit = toPersianDigits((spec.unit ?? "").trim());
  if (!rawUnit || rawValue.includes(rawUnit)) return rawValue;
  return `${rawValue} ${rawUnit}`;
}

/**
 * Full display value for specification tables. Boolean specs are always shown
 * explicitly as «دارد» / «ندارد» next to their attribute label.
 */
export function formatSpecValue(spec: SpecLike | null | undefined): string {
  if (!spec) return "—";
  const boolState = getBooleanSpecState(spec);
  if (boolState === "positive") return "دارد";
  if (boolState === "negative") return "ندارد";

  const rawValue = toPersianDigits(String(spec.value ?? "").trim());
  if (!rawValue) return "—";
  const rawUnit = toPersianDigits((spec.unit ?? "").trim());
  if (!rawUnit || rawValue.includes(rawUnit)) return rawValue;
  return `${rawValue} ${rawUnit}`;
}

/* -------------------------------------------------------------------------- */
/* Media URL resolution                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Resolves backend media URLs to a browser-reachable public API origin.
 * Rewrites Docker-internal origins (`http://backend:8000/...`) and relative
 * `/media/...` paths to `NEXT_PUBLIC_API_URL` (falling back to localhost:8000).
 */
export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const raw = String(url).trim();
  if (!raw) return null;

  if (raw.startsWith("data:") || raw.startsWith("blob:")) {
    return raw;
  }

  if (raw.startsWith("//")) {
    const parsed = (() => {
      try {
        return new URL(`https:${raw}`);
      } catch {
        return null;
      }
    })();
    if (!parsed) return `https:${raw}`;
    const isInternal = parsed.hostname.toLowerCase() === "backend";
    if (isInternal || parsed.pathname.startsWith("/media/")) {
      return `${getPublicApiBaseUrl()}${parsed.pathname}${parsed.search}`;
    }
    return `https:${raw}`;
  }

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      const isInternal = parsed.hostname.toLowerCase() === "backend";
      if (isInternal || parsed.pathname.startsWith("/media/")) {
        return `${getPublicApiBaseUrl()}${parsed.pathname}${parsed.search}`;
      }
      return raw;
    } catch {
      return raw;
    }
  }

  if (raw.startsWith("/media/")) {
    return `${getPublicApiBaseUrl()}${raw}`;
  }

  if (raw.startsWith("/")) {
    return raw;
  }

  // Relative upload path such as `products/monitor.webp`.
  return `${getPublicApiBaseUrl()}/${raw.replace(/^\/+/, "")}`;
}

/* -------------------------------------------------------------------------- */
/* Compare list helpers (client only)                                         */
/* -------------------------------------------------------------------------- */

export function readCompareSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0,
    );
  } catch {
    return [];
  }
}

export function toggleCompareSlug(
  slug: string,
  maxItems = 4,
): { inCompare: boolean; slugs: string[] } {
  const current = readCompareSlugs();
  const exists = current.includes(slug);
  const slugs = exists
    ? current.filter((item) => item !== slug)
    : [...current, slug].slice(-Math.max(1, maxItems));

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(slugs));
    } catch {
      // Storage can be unavailable in privacy modes; keep the UI responsive.
    }
    try {
      window.dispatchEvent(
        new CustomEvent(COMPARE_EVENT, {
          detail: { slugs, slug, added: !exists },
        }),
      );
    } catch {
      // Ignore environments without CustomEvent support.
    }
  }

  return { inCompare: !exists, slugs };
}

export function formatPersianDate(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  } catch {
    return "";
  }
}
