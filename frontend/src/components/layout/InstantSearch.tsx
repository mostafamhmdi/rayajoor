"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Layers, Loader2, Search, X } from "lucide-react";

import { searchProducts } from "../../lib/api";
import type { ProductCard } from "../../lib/types";
import {
  FOCUS_SEARCH_EVENT,
  cn,
  formatPersianNumber,
  formatToman,
  resolveMediaUrl,
} from "../../lib/utils";
import { Skeleton } from "../ui/Skeleton";

export interface InstantSearchProps {
  className?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function InstantSearch({ className, autoFocus = false, onNavigate }: InstantSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ProductCard[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim();
  const searchHref = `/products?q=${encodeURIComponent(trimmedQuery)}`;

  /* Focus on mount when rendered inside the mobile search tray. */
  useEffect(() => {
    if (!autoFocus) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, [autoFocus]);

  /* Debounced live Meilisearch query (250ms). */
  useEffect(() => {
    if (!trimmedQuery) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      setHasSearched(false);
      setOpen(false);
      return;
    }

    setLoading(true);
    setOpen(true);
    setHasSearched(false);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await searchProducts(
          { q: trimmedQuery, page_size: 6 },
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        setItems(response.items ?? []);
        setTotal(response.total ?? 0);
        setHasSearched(true);
      } catch {
        if (controller.signal.aborted) return;
        setItems([]);
        setTotal(0);
        setHasSearched(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery]);

  /* Keyboard shortcuts: Ctrl/Cmd+K and "/" focus, Esc closes. */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  /* Allow header search icon to focus this input. */
  useEffect(() => {
    const focusHandler = () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener(FOCUS_SEARCH_EVENT, focusHandler);
    return () => window.removeEventListener(FOCUS_SEARCH_EVENT, focusHandler);
  }, []);

  /* Close on outside click. */
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const closeAndNotify = () => {
    setOpen(false);
    onNavigate?.();
  };

  const handleClear = () => {
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedQuery) return;
    closeAndNotify();
    router.push(searchHref);
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={handleSubmit} role="search" className="relative">
        <div className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-slate-400">
          <Search className="h-[17px] w-[17px]" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (event.target.value.trim()) setOpen(true);
          }}
          onFocus={() => {
            if (trimmedQuery) setOpen(true);
          }}
          placeholder="جست‌وجوی محصول، برند یا مدل..."
          aria-label="جست‌وجوی محصولات"
          role="combobox"
          aria-expanded={open}
          aria-controls="instant-search-results"
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          dir="auto"
          className="h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 pr-10 pl-16 text-[13px] font-medium text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 hover:bg-white focus:border-blue-500/60 focus:bg-white focus:shadow-[0_0_0_4px_rgba(37,99,235,0.1)] focus:outline-none"
        />

        <div className="absolute inset-y-0 left-2.5 flex items-center gap-1.5">
          {loading ? (
            <Loader2 className="ml-1 h-4 w-4 animate-spin text-blue-600" />
          ) : null}
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="پاک کردن جست‌وجو"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <>
              <kbd className="hidden items-center rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[10px] font-semibold text-slate-500 shadow-sm sm:inline-flex">
                Ctrl K
              </kbd>
              <kbd className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-500 shadow-sm sm:hidden">
                /
              </kbd>
            </>
          )}
        </div>
      </form>

      <AnimatePresence>
        {open && trimmedQuery ? (
          <motion.div
            id="instant-search-results"
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-[min(88vw,26rem)] overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-[0_28px_70px_-24px_rgba(15,23,42,0.28)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <span className="text-[11px] font-bold text-slate-500">جست‌وجوی زنده انبار</span>
              {!loading && hasSearched ? (
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  {total > 0
                    ? `${formatPersianNumber(total)} نتیجه`
                    : "بدون نتیجه"}
                </span>
              ) : null}
            </div>

            {loading ? (
              <div className="space-y-2.5 p-3">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-3 rounded-xl p-1.5">
                    <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-4/5 rounded-md" />
                      <Skeleton className="h-3 w-2/5 rounded-md" />
                    </div>
                    <Skeleton className="h-4 w-16 rounded-md" />
                  </div>
                ))}
              </div>
            ) : hasSearched && items.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-9 text-center">
                <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
                  <Search className="h-5 w-5" />
                </span>
                <p className="text-[13px] font-bold text-slate-800">
                  نتیجه‌ای برای «{trimmedQuery}» پیدا نشد
                </p>
                <p className="mt-1.5 text-[11.5px] leading-6 text-slate-500">
                  عبارت دیگری را امتحان کنید یا همه محصولات فروشگاه را ببینید.
                </p>
              </div>
            ) : (
              <ul className="max-h-[22rem] overflow-y-auto p-2">
                {items.map((item) => {
                  const imageSrc = resolveMediaUrl(item.primary_image_url);
                  return (
                    <li key={item.id} role="option" aria-selected={false}>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeAndNotify}
                        className="group flex items-center gap-3 rounded-xl p-2.5 transition-colors duration-150 hover:bg-slate-50"
                      >
                        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50">
                          {imageSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imageSrc}
                              alt={item.title}
                              loading="lazy"
                              className="h-full w-full object-contain p-1.5 transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <Layers className="h-5 w-5 text-slate-300" />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-bold text-slate-900 transition-colors group-hover:text-blue-700">
                            {item.title}
                          </span>
                          <span className="mt-1.5 flex items-center gap-2 text-[10.5px] font-medium text-slate-500">
                            {item.brand_name ? <span>{item.brand_name}</span> : null}
                            {item.brand_name ? <span className="text-slate-300">•</span> : null}
                            <span className="inline-flex items-center gap-1">
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  item.has_stock ? "bg-emerald-500" : "bg-slate-300",
                                )}
                              />
                              {item.has_stock ? "موجود" : "ناموجود"}
                            </span>
                          </span>
                        </span>

                        <span className="shrink-0 text-left text-[11.5px] font-extrabold text-slate-900 tabular-nums">
                          {item.min_price_toman > 0
                            ? formatToman(item.min_price_toman)
                            : "استعلام"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            <Link
              href={searchHref}
              onClick={closeAndNotify}
              className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-[12px] font-bold text-blue-700 transition-colors hover:bg-blue-50/70"
            >
              <span>مشاهده همه نتایج</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
