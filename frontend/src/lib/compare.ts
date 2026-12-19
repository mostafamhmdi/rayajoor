/**
 * Shared client-side Compare store for Raya Joor.
 *
 * Persists up to 4 product slugs in `localStorage["rayajoor_compare"]` and
 * broadcasts every mutation through the unified `rayajoor:compare-updated`
 * event so ProductCard, ProductPurchasePanel, SiteHeader, CompareDock and the
 * `/compare` workspace stay perfectly in sync.
 */

import {
  COMPARE_EVENT,
  COMPARE_STORAGE_KEY,
  readCompareSlugs as readRawCompareSlugs,
} from "./utils";

export const MAX_COMPARE_ITEMS = 4;

export interface CompareUpdatedDetail {
  slugs: string[];
  slug?: string;
  added?: boolean;
  cleared?: boolean;
}

export interface CompareMutationResult {
  slugs: string[];
  inCompare: boolean;
  added: boolean;
  full: boolean;
}

export function normalizeCompareSlugs(input: unknown): string[] {
  const source = Array.isArray(input) ? input : [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of source) {
    if (typeof item !== "string") continue;
    const slug = item.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    result.push(slug);
    if (result.length >= MAX_COMPARE_ITEMS) break;
  }

  return result;
}

function emitCompareUpdated(slugs: string[], detail: Omit<CompareUpdatedDetail, "slugs"> = {}) {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent<CompareUpdatedDetail>(COMPARE_EVENT, {
        detail: { slugs, ...detail },
      }),
    );
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

export function getCompareSlugs(): string[] {
  if (typeof window === "undefined") return [];
  return normalizeCompareSlugs(readRawCompareSlugs());
}

export function persistCompareSlugs(
  slugs: string[],
  detail: Omit<CompareUpdatedDetail, "slugs"> = {},
  broadcast = true,
): string[] {
  const normalized = normalizeCompareSlugs(slugs);
  if (typeof window === "undefined") return normalized;

  try {
    if (normalized.length === 0) {
      window.localStorage.removeItem(COMPARE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // Storage may be unavailable in private modes; events still keep UI in sync.
  }

  if (broadcast) {
    emitCompareUpdated(normalized, detail);
  }
  return normalized;
}

export function isInCompare(slug: string): boolean {
  return getCompareSlugs().includes(slug.trim());
}

export function addCompareSlug(slug: string): CompareMutationResult {
  const clean = slug.trim();
  const current = getCompareSlugs();
  if (!clean) {
    return { slugs: current, inCompare: false, added: false, full: false };
  }
  if (current.includes(clean)) {
    return { slugs: current, inCompare: true, added: false, full: false };
  }
  if (current.length >= MAX_COMPARE_ITEMS) {
    return { slugs: current, inCompare: false, added: false, full: true };
  }
  const slugs = persistCompareSlugs([...current, clean], {
    slug: clean,
    added: true,
  });
  return { slugs, inCompare: true, added: true, full: false };
}

export function removeCompareSlug(slug: string): string[] {
  const clean = slug.trim();
  const current = getCompareSlugs();
  if (!clean || !current.includes(clean)) return current;
  return persistCompareSlugs(
    current.filter((item) => item !== clean),
    { slug: clean, added: false },
  );
}

export function toggleCompareSlug(slug: string): CompareMutationResult {
  const clean = slug.trim();
  const current = getCompareSlugs();

  if (clean && current.includes(clean)) {
    const slugs = persistCompareSlugs(
      current.filter((item) => item !== clean),
      { slug: clean, added: false },
    );
    return { slugs, inCompare: false, added: false, full: false };
  }

  if (current.length >= MAX_COMPARE_ITEMS) {
    return { slugs: current, inCompare: false, added: false, full: true };
  }

  const slugs = persistCompareSlugs([...current, clean], {
    slug: clean,
    added: true,
  });
  return { slugs, inCompare: true, added: true, full: false };
}

export function clearCompareSlugs(): string[] {
  return persistCompareSlugs([], { cleared: true });
}

export function subscribeCompare(listener: (slugs: string[]) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleCustom = () => listener(getCompareSlugs());
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === COMPARE_STORAGE_KEY) {
      listener(getCompareSlugs());
    }
  };

  window.addEventListener(COMPARE_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  listener(getCompareSlugs());

  return () => {
    window.removeEventListener(COMPARE_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}
