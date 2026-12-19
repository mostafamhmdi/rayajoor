"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  Menu,
  Phone,
  Scale,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";

import { BRAND_CONFIG } from "../../config/brand";
import { getCartApi, readCartSessionKey } from "../../lib/api";
import {
  openCartDrawer,
  type CartUpdatedDetail,
} from "../../lib/cart-events";
import type { Category } from "../../lib/types";
import {
  CART_COUNT_STORAGE_KEY,
  CART_EVENT,
  CART_STORAGE_KEY,
  COMPARE_EVENT,
  COMPARE_STORAGE_KEY,
  cn,
  formatPersianNumber,
} from "../../lib/utils";
import { BrandLogo } from "../brand/BrandLogo";
import { buttonVariants } from "../ui/Button";
import { InstantSearch } from "./InstantSearch";

export interface SiteHeaderProps {
  categories: Category[];
}

function countStoredItems(value: unknown): number {
  if (Array.isArray(value)) {
    return value.reduce((total, entry) => total + countStoredItems(entry), 0);
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.quantity === "number") {
      return Math.max(0, Math.round(record.quantity));
    }
    if (Array.isArray(record.items)) {
      return countStoredItems(record.items);
    }
    return Object.values(record).reduce<number>((total, entry) => {
      if (typeof entry === "number") return total + Math.max(0, Math.round(entry));
      return total + countStoredItems(entry);
    }, 0);
  }
  return 0;
}

function readCompareCount(): number {
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((slug) => typeof slug === "string" && slug.trim()).length;
    }
    return countStoredItems(parsed);
  } catch {
    return 0;
  }
}

function readCartCount(): number {
  try {
    const storedCount = window.localStorage.getItem(CART_COUNT_STORAGE_KEY);
    if (storedCount !== null) {
      const numeric = Number(storedCount);
      if (Number.isFinite(numeric)) return Math.max(0, Math.round(numeric));
    }
  } catch {
    // Ignore unreadable storage and fall back to the legacy local snapshot.
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return 0;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.reduce((total, entry) => {
        if (entry && typeof entry === "object") return total + countStoredItems(entry);
        return total + 1;
      }, 0);
    }
    return countStoredItems(parsed);
  } catch {
    return 0;
  }
}

function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({ categories }: SiteHeaderProps) {
  const pathname = usePathname();
  const [compareCount, setCompareCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  /* Live compare & cart badge counters, hydrated from the server when a session exists. */
  useEffect(() => {
    let active = true;
    const syncCompare = () => setCompareCount(readCompareCount());
    const syncCart: EventListener = (event) => {
      const detail = (event as CustomEvent<CartUpdatedDetail>).detail;
      const liveCount =
        detail?.itemsCount ?? detail?.cart?.items_count ?? detail?.items_count;
      if (typeof liveCount === "number" && Number.isFinite(liveCount)) {
        setCartCount(Math.max(0, Math.round(liveCount)));
        return;
      }
      setCartCount(readCartCount());
    };
    const syncAll = () => {
      syncCompare();
      setCartCount(readCartCount());
    };
    syncAll();
    window.addEventListener(COMPARE_EVENT, syncCompare);
    window.addEventListener(CART_EVENT, syncCart);
    window.addEventListener("storage", syncAll);

    /* Avoid creating empty carts on cold visits without a persisted session. */
    if (readCartSessionKey()) {
      getCartApi()
        .then((cart) => {
          if (!active) return;
          setCartCount(Math.max(0, Math.round(Number(cart?.items_count ?? 0))));
        })
        .catch(() => {
          // Keep the cached badge; the drawer surfaces any API error on demand.
        });
    }

    return () => {
      active = false;
      window.removeEventListener(COMPARE_EVENT, syncCompare);
      window.removeEventListener(CART_EVENT, syncCart);
      window.removeEventListener("storage", syncAll);
    };
  }, []);

  /* Close mobile trays whenever the route changes. */
  useEffect(() => {
    setMobileOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  /* Subtle elevation once the page scrolls. */
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* Lock background scroll + Esc close for the mobile slide-over. */
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const secondaryNav = BRAND_CONFIG.navigation.filter((item) => item.href !== "/products");

  const navLinkClass = (href: string) =>
    cn(
      "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] font-bold transition-colors duration-200",
      isActivePath(pathname, href)
        ? "bg-blue-50 text-blue-700"
        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950",
    );

  return (
    <>
      {/* Slim store assurance bar */}
      <div className="border-b border-slate-200/60 bg-[linear-gradient(90deg,#F8FAFC_0%,#EFF6FF_50%,#ECFEFF_100%)] text-[11px] text-slate-600">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
            <span className="whitespace-nowrap font-semibold text-slate-700">
              تضمین اصالت کالا و گارانتی معتبر
            </span>
            <span className="text-blue-400">•</span>
            <span className="hidden whitespace-nowrap sm:inline">قیمت شفاف تومانی</span>
            <span className="hidden text-blue-400 sm:inline">•</span>
            <span className="hidden whitespace-nowrap md:inline">ارسال سریع سراسری</span>
          </div>
          <a
            href={BRAND_CONFIG.supportPhoneHref}
            className="hidden shrink-0 items-center gap-1.5 font-semibold text-slate-600 transition-colors hover:text-blue-700 lg:inline-flex"
          >
            <Phone className="h-3.5 w-3.5 text-blue-600" />
            <span className="tabular-nums" dir="ltr">
              {BRAND_CONFIG.supportPhone}
            </span>
          </a>
        </div>
      </div>

      {/* Glassmorphic sticky navbar */}
      <header
        className={cn(
          "sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl transition-shadow duration-300",
          scrolled && "shadow-[0_12px_36px_-28px_rgba(15,23,42,0.4)]",
        )}
      >
        <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-2.5 px-4 sm:px-6 lg:gap-3 lg:px-8">
          <Link
            href="/"
            aria-label="صفحه اصلی رایا جور"
            className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2"
          >
            <BrandLogo size="md" priority />
          </Link>

          <nav className="hidden shrink-0 items-center gap-0.5 lg:flex" aria-label="ناوبری اصلی">
            <Link href="/products" className={navLinkClass("/products")}>
              فروشگاه
            </Link>

            <div className="group relative">
              <button
                type="button"
                aria-haspopup="true"
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] font-bold text-slate-600 transition-colors duration-200 hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45",
                  pathname?.startsWith("/category") && "bg-blue-50 text-blue-700",
                )}
              >
                دسته‌بندی‌ها
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-180" />
              </button>

              <div className="invisible absolute right-0 top-full z-50 w-64 translate-y-1.5 pt-2 opacity-0 transition-all duration-200 ease-out group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-2 shadow-[0_26px_60px_-24px_rgba(15,23,42,0.28)] backdrop-blur-xl">
                  {categories.length > 0 ? (
                    categories.slice(0, 8).map((category) => (
                      <Link
                        key={category.id}
                        href={`/category/${category.slug}`}
                        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-blue-50/80 hover:text-blue-700"
                      >
                        <span>{category.name}</span>
                        <span className="text-[10.5px] font-medium text-slate-400 tabular-nums">
                          {formatPersianNumber(category.product_count)}
                        </span>
                      </Link>
                    ))
                  ) : (
                    <span className="block px-3 py-2.5 text-[12px] text-slate-500">
                      دسته‌بندی‌ها به‌زودی نمایش داده می‌شوند.
                    </span>
                  )}
                  <Link
                    href="/products"
                    className="mt-1 flex items-center justify-between border-t border-slate-100 px-3 pb-2 pt-3 text-[12px] font-bold text-blue-700 transition-colors hover:text-blue-800"
                  >
                    <span>همه محصولات فروشگاه</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {secondaryNav.map((item) => (
              <Link key={item.href} href={item.href} className={navLinkClass(item.href)}>
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Instant Meilisearch bar (desktop / tablet) */}
          <div className="hidden min-w-0 flex-1 items-center justify-center px-2 md:flex">
            <InstantSearch className="w-full max-w-md lg:max-w-xl" />
          </div>

          <div className="mr-auto flex items-center gap-1.5 sm:gap-2 md:mr-0">
            {/* Mobile search toggle */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((previous) => !previous);
                setMobileOpen(false);
              }}
              aria-label="جست‌وجوی محصولات"
              aria-expanded={mobileSearchOpen}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 md:hidden",
                mobileSearchOpen
                  ? "border-blue-500/40 bg-blue-50 text-blue-700"
                  : "border-slate-200/80 bg-white/70 text-slate-600 hover:border-blue-400/40 hover:bg-blue-50/60 hover:text-blue-700",
              )}
            >
              <Search className="h-[17px] w-[17px]" />
            </button>

            <Link
              href="/compare"
              aria-label="مقایسه محصولات"
              title="مقایسه محصولات"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-600 transition-all duration-200 hover:border-blue-500/40 hover:bg-blue-50/60 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2"
            >
              <Scale className="h-[17px] w-[17px]" />
              {compareCount > 0 ? (
                <span className="absolute -left-1.5 -top-1.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-extrabold text-white shadow-sm ring-2 ring-white tabular-nums">
                  {formatPersianNumber(compareCount)}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setMobileSearchOpen(false);
                openCartDrawer();
              }}
              aria-label="سبد خرید"
              title="سبد خرید"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-600 transition-all duration-200 hover:border-blue-500/40 hover:bg-blue-50/60 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2"
            >
              <ShoppingCart className="h-[17px] w-[17px]" />
              {cartCount > 0 ? (
                <span className="absolute -left-1.5 -top-1.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-extrabold text-white shadow-sm ring-2 ring-white tabular-nums">
                  {formatPersianNumber(cartCount)}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(true);
                setMobileSearchOpen(false);
              }}
              aria-label="باز کردن منو"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-700 transition-all duration-200 hover:border-blue-400/40 hover:bg-blue-50/60 hover:text-blue-700 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile instant search tray */}
        <AnimatePresence>
          {mobileSearchOpen ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-visible border-t border-slate-200/70 bg-white/95 px-4 py-3 backdrop-blur-xl md:hidden"
            >
              <InstantSearch
                autoFocus
                onNavigate={() => setMobileSearchOpen(false)}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Mobile RTL slide-over menu */}
      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-[70] bg-slate-950/30 backdrop-blur-[2px] lg:hidden"
            />
            <motion.aside
              key="mobile-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              role="dialog"
              aria-modal="true"
              aria-label="منوی موبایل رایا جور"
              className="fixed inset-y-0 right-0 z-[80] flex w-[86vw] max-w-sm flex-col border-l border-slate-200/80 bg-white shadow-2xl lg:hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  aria-label="صفحه اصلی رایا جور"
                >
                  <BrandLogo size="sm" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="بستن منو"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                <nav aria-label="ناوبری موبایل" className="space-y-1">
                  <Link
                    href="/products"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <span>فروشگاه قطعات</span>
                    <ArrowLeft className="h-4 w-4 text-slate-400" />
                  </Link>
                  {secondaryNav.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-blue-50/70 hover:text-blue-700"
                    >
                      <span>{item.label}</span>
                      <ArrowLeft className="h-4 w-4 text-slate-400" />
                    </Link>
                  ))}
                  <Link
                    href="/compare"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <span>مقایسه دو به دو قطعات</span>
                    <ArrowLeft className="h-4 w-4 text-slate-400" />
                  </Link>
                </nav>

                <div className="mt-7">
                  <div className="mb-2.5 flex items-center justify-between px-1">
                    <span className="text-[11.5px] font-extrabold text-slate-400">
                      دسته‌بندی‌ها
                    </span>
                    <span className="text-[10.5px] text-slate-400 tabular-nums">
                      {formatPersianNumber(categories.length)} دسته
                    </span>
                  </div>
                  {categories.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {categories.map((category) => (
                        <Link
                          key={category.id}
                          href={`/category/${category.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:border-blue-400/40 hover:bg-blue-50/70"
                        >
                          <span className="block text-[12.5px] font-bold text-slate-800">
                            {category.name}
                          </span>
                          <span className="mt-1 block text-[10.5px] text-slate-400 tabular-nums">
                            {formatPersianNumber(category.product_count)} محصول
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-3 text-[12px] leading-6 text-slate-500">
                      دسته‌بندی‌ها به‌زودی نمایش داده می‌شوند.
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 p-5">
                <a
                  href={BRAND_CONFIG.supportPhoneHref}
                  className="mb-3 flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
                    <Phone className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10.5px] font-medium text-slate-500">
                      مشاوره تلفنی خرید
                    </span>
                    <span
                      className="block text-[13px] font-extrabold text-slate-900 tabular-nums"
                      dir="ltr"
                    >
                      {BRAND_CONFIG.supportPhone}
                    </span>
                  </span>
                </a>
                <Link
                  href="/products"
                  onClick={() => setMobileOpen(false)}
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    className: "w-full",
                  })}
                >
                  ورود به فروشگاه قطعات
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}
