"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from "lucide-react";

import {
  ApiError,
  getCartApi,
  removeCartItemApi,
  updateCartItemApi,
} from "../../lib/api";
import {
  OPEN_CART_DRAWER_EVENT,
  type CartUpdatedDetail,
} from "../../lib/cart-events";
import type { Cart, CartItem } from "../../lib/types";
import {
  CART_EVENT,
  cn,
  formatPersianNumber,
  formatToman,
  resolveMediaUrl,
} from "../../lib/utils";
import { buttonVariants } from "../ui/Button";

type BusyMode = "quantity" | "delete";

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.detail) return error.detail;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function CartItemRow({
  item,
  busy,
  busyMode,
  onQuantityChange,
  onRemove,
  onNavigate,
}: {
  item: CartItem;
  busy: boolean;
  busyMode: BusyMode | null;
  onQuantityChange: (item: CartItem, nextQuantity: number) => void;
  onRemove: (item: CartItem) => void;
  onNavigate: () => void;
}) {
  const imageSrc = resolveMediaUrl(item.image_url);
  const maxStock = Math.max(1, item.stock_quantity ?? 1);
  const canIncrease = item.quantity < maxStock && item.availability_status === "in_stock";
  const canDecrease = item.quantity > 1;
  const productHref = `/products/${item.product_slug}`;

  return (
    <li
      aria-busy={busy}
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_16px_38px_-34px_rgba(15,23,42,0.45)] transition-opacity",
        busy && "opacity-80",
      )}
    >
      <div className="flex items-start gap-3">
        <Link
          href={productHref}
          onClick={onNavigate}
          aria-label={item.product_title}
          className="relative inline-flex h-[82px] w-[82px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-[radial-gradient(circle_at_50%_15%,#ffffff_0%,#f8fafc_55%,#eef2f7_100%)]"
        >
          {imageSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageSrc}
              alt={item.product_title}
              loading="lazy"
              className="h-full w-full object-contain p-1.5"
            />
          ) : (
            <ShoppingBag className="h-7 w-7 text-slate-300" />
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={productHref}
              onClick={onNavigate}
              className="line-clamp-2 text-[12.5px] font-extrabold leading-6 text-slate-900 transition-colors hover:text-blue-700"
            >
              {item.product_title}
            </Link>
            <button
              type="button"
              onClick={() => onRemove(item)}
              disabled={busy}
              aria-label={`حذف ${item.product_title} از سبد خرید`}
              title="حذف از سبد خرید"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/35 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy && busyMode === "delete" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <span className="mt-1.5 inline-flex max-w-full items-center rounded-lg border border-blue-200/70 bg-blue-50/80 px-2 py-0.5 text-[10px] font-bold text-blue-700">
            <span className="truncate">{item.variant_title || "نسخه استاندارد"}</span>
          </span>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label={`تعداد ${item.product_title}`}
              className="inline-flex h-9 items-center rounded-xl border border-slate-200/90 bg-slate-50/80 px-1"
            >
              <button
                type="button"
                aria-label="افزایش تعداد"
                onClick={() => onQuantityChange(item, item.quantity + 1)}
                disabled={busy || !canIncrease}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-white hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/35 disabled:pointer-events-none disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <span
                aria-live="polite"
                className="inline-flex min-w-[2rem] items-center justify-center gap-1 text-center text-[12.5px] font-black text-slate-900 tabular-nums"
              >
                {formatPersianNumber(item.quantity)}
                {busy && busyMode === "quantity" ? (
                  <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                ) : null}
              </span>
              <button
                type="button"
                aria-label="کاهش تعداد"
                onClick={() => onQuantityChange(item, item.quantity - 1)}
                disabled={busy || !canDecrease}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-white hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/35 disabled:pointer-events-none disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="text-left">
              <span className="block text-[12.5px] font-black leading-5 text-slate-950 tabular-nums">
                {formatToman(item.line_total_toman)}
              </span>
              <span className="mt-0.5 block text-[9.5px] font-semibold text-slate-400 tabular-nums">
                قیمت واحد: {formatToman(item.unit_price_toman)}
              </span>
            </div>
          </div>

          {item.quantity >= maxStock ? (
            <p className="mt-2 text-[9.5px] font-semibold text-amber-600 tabular-nums">
              حداکثر موجودی این نسخه {formatPersianNumber(maxStock)} عدد است.
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function CartDrawer() {
  const [open, setOpen] = useState(false);
  const [cart, setCart] = useState<Cart | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<number | null>(null);
  const [busyMode, setBusyMode] = useState<BusyMode | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const loadCart = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getCartApi();
      setCart(data);
      setLoaded(true);
    } catch (error) {
      setLoadError(
        getErrorMessage(
          error,
          "دریافت سبد خرید ناموفق بود؛ لطفاً دوباره تلاش کنید.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  /* Open from anywhere + live cart sync. */
  useEffect(() => {
    const handleOpen = () => {
      setActionError(null);
      setOpen(true);
    };
    const handleCartUpdated: EventListener = (event) => {
      const detail = (event as CustomEvent<CartUpdatedDetail>).detail;
      if (detail?.cart) {
        setCart(detail.cart);
        setLoaded(true);
      }
    };
    window.addEventListener(OPEN_CART_DRAWER_EVENT, handleOpen);
    window.addEventListener(CART_EVENT, handleCartUpdated);
    return () => {
      window.removeEventListener(OPEN_CART_DRAWER_EVENT, handleOpen);
      window.removeEventListener(CART_EVENT, handleCartUpdated);
    };
  }, []);

  /* Refresh from the server whenever the drawer opens. */
  useEffect(() => {
    if (!open) return;
    void loadCart();
  }, [open, loadCart]);

  /* Lock scroll + close on Escape. */
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  /* Move focus into the dialog when opened. */
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => closeButtonRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  const handleQuantityChange = async (item: CartItem, nextQuantity: number) => {
    if (busyItemId !== null) return;
    const maxStock = Math.max(1, item.stock_quantity ?? 1);
    const clamped = Math.max(1, Math.min(nextQuantity, maxStock));
    if (clamped === item.quantity) return;

    setActionError(null);
    setBusyItemId(item.item_id);
    setBusyMode("quantity");

    const previousCart = cart;
    if (cart) {
      const optimisticItems = cart.items.map((entry) =>
        entry.item_id === item.item_id
          ? {
              ...entry,
              quantity: clamped,
              line_total_toman: entry.unit_price_toman * clamped,
            }
          : entry,
      );
      setCart({
        ...cart,
        items: optimisticItems,
        items_count: optimisticItems.reduce((sum, entry) => sum + entry.quantity, 0),
        subtotal_toman: optimisticItems.reduce(
          (sum, entry) => sum + entry.line_total_toman,
          0,
        ),
      });
    }

    try {
      const updated = await updateCartItemApi(item.item_id, clamped);
      setCart(updated);
      setLoaded(true);
    } catch (error) {
      setCart(previousCart);
      setActionError(
        getErrorMessage(error, "به‌روزرسانی تعداد ناموفق بود؛ لطفاً دوباره تلاش کنید."),
      );
    } finally {
      setBusyItemId(null);
      setBusyMode(null);
    }
  };

  const handleRemove = async (item: CartItem) => {
    if (busyItemId !== null) return;
    setActionError(null);
    setBusyItemId(item.item_id);
    setBusyMode("delete");
    const previousCart = cart;
    if (cart) {
      const optimisticItems = cart.items.filter(
        (entry) => entry.item_id !== item.item_id,
      );
      setCart({
        ...cart,
        items: optimisticItems,
        items_count: optimisticItems.reduce((sum, entry) => sum + entry.quantity, 0),
        subtotal_toman: optimisticItems.reduce(
          (sum, entry) => sum + entry.line_total_toman,
          0,
        ),
      });
    }
    try {
      const updated = await removeCartItemApi(item.item_id);
      setCart(updated);
      setLoaded(true);
    } catch (error) {
      setCart(previousCart);
      setActionError(
        getErrorMessage(error, "حذف کالا از سبد خرید ناموفق بود؛ لطفاً دوباره تلاش کنید."),
      );
    } finally {
      setBusyItemId(null);
      setBusyMode(null);
    }
  };

  const items = cart?.items ?? [];
  const itemsCount = cart?.items_count ?? 0;
  const subtotal = cart?.subtotal_toman ?? 0;
  const isInitialLoading = loading && !loaded && !cart;
  const showEmpty =
    !isInitialLoading && !loadError && loaded && items.length === 0;
  const showItems = items.length > 0;

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-[90] bg-slate-950/35 backdrop-blur-[3px]"
          />

          <motion.aside
            key="cart-panel"
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="fixed inset-y-0 left-0 z-[100] flex w-full max-w-md flex-col border-r border-slate-200/80 bg-[#F8FAFC] shadow-[24px_0_70px_-30px_rgba(15,23,42,0.55)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,#2563EB_0%,#06B6D4_100%)]"
            />

            {/* Header */}
            <header className="relative flex items-center justify-between gap-3 border-b border-slate-200/70 bg-white/90 px-4 py-4 backdrop-blur sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/70 bg-blue-50 text-blue-600">
                  <ShoppingCart className="h-[18px] w-[18px]" />
                  {loading && loaded ? (
                    <span className="absolute -left-1 -top-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm">
                      <Loader2 className="h-3 w-3 animate-spin" />
                    </span>
                  ) : null}
                </span>
                <div className="min-w-0">
                  <h2
                    id="cart-drawer-title"
                    className="text-[15px] font-black tracking-tight text-slate-950"
                  >
                    سبد خرید رایا جور
                  </h2>
                  <p className="mt-0.5 text-[10.5px] font-semibold text-slate-400 tabular-nums">
                    {itemsCount > 0
                      ? `${formatPersianNumber(itemsCount)} قلم کالا در سبد شما`
                      : "آماده انتخاب قطعات بعدی"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {itemsCount > 0 ? (
                  <span className="inline-flex h-7 min-w-[2rem] items-center justify-center rounded-full border border-blue-200/70 bg-blue-50 px-2.5 text-[11px] font-extrabold text-blue-700 tabular-nums">
                    {formatPersianNumber(itemsCount)} قلم
                  </span>
                ) : null}
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="بستن سبد خرید"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {actionError ? (
                <div
                  role="alert"
                  className="mb-3.5 flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/90 px-3.5 py-2.5 text-[11px] font-bold leading-6 text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1">{actionError}</span>
                </div>
              ) : null}

              {isInitialLoading ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-16 text-center"
                >
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  <span className="text-[11.5px] font-bold text-slate-500">
                    در حال بارگذاری سبد خرید…
                  </span>
                </div>
              ) : !loaded && loadError ? (
                <div
                  role="alert"
                  className="flex flex-col items-center justify-center rounded-2xl border border-rose-200/80 bg-white px-5 py-12 text-center"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-rose-600">
                    <AlertCircle className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-[13px] font-extrabold text-slate-900">
                    دریافت سبد خرید ناموفق بود
                  </h3>
                  <p className="mt-1.5 max-w-xs text-[11px] leading-6 text-slate-500">
                    {loadError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadCart()}
                    className={buttonVariants({
                      variant: "secondary",
                      size: "sm",
                      className: "mt-4 rounded-xl",
                    })}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    تلاش دوباره
                  </button>
                </div>
              ) : showEmpty ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 bg-white px-5 py-14 text-center">
                  <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-200/70 bg-blue-50 text-blue-600 shadow-[0_18px_38px_-26px_rgba(37,99,235,0.55)]">
                    <ShoppingBag className="h-8 w-8" />
                  </span>
                  <h3 className="mt-4 text-[16px] font-black tracking-tight text-slate-950">
                    سبد خرید شما خالی است
                  </h3>
                  <p className="mt-2 max-w-xs text-[11.5px] leading-7 text-slate-500">
                    محصول موردنظر خود را از فروشگاه رایا جور انتخاب کنید تا در این
                    بخش برای ثبت پیش‌سفارش نمایش داده شود.
                  </p>
                  <Link
                    href="/products"
                    onClick={() => setOpen(false)}
                    className={buttonVariants({
                      variant: "primary",
                      size: "md",
                      className: "mt-5 rounded-xl px-5",
                    })}
                  >
                    مشاهده محصولات فروشگاه
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                </div>
              ) : showItems ? (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <CartItemRow
                      key={item.item_id}
                      item={item}
                      busy={busyItemId === item.item_id}
                      busyMode={busyItemId === item.item_id ? busyMode : null}
                      onQuantityChange={handleQuantityChange}
                      onRemove={handleRemove}
                      onNavigate={() => setOpen(false)}
                    />
                  ))}
                </ul>
              ) : (
                <div
                  role="status"
                  className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-16 text-center"
                >
                  {loadError ? (
                    <>
                      <AlertCircle className="h-6 w-6 text-rose-500" />
                      <p className="text-[11.5px] font-bold leading-6 text-slate-600">
                        {loadError}
                      </p>
                      <button
                        type="button"
                        onClick={() => void loadCart()}
                        className={buttonVariants({
                          variant: "secondary",
                          size: "sm",
                          className: "rounded-xl",
                        })}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        تلاش دوباره
                      </button>
                    </>
                  ) : (
                    <>
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                      <span className="text-[11.5px] font-bold text-slate-500">
                        در حال بارگذاری سبد خرید…
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Sticky footer */}
            {showItems ? (
              <footer className="border-t border-slate-200/80 bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-18px_40px_-34px_rgba(15,23,42,0.4)] backdrop-blur sm:px-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <span className="block text-[10.5px] font-bold text-slate-400">
                      جمع کل سبد خرید
                    </span>
                    <span className="mt-0.5 block text-[21px] font-black leading-8 tracking-tight text-slate-950 tabular-nums">
                      {formatToman(subtotal)}
                    </span>
                  </div>
                  <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[9.5px] font-bold text-emerald-700">
                    <Truck className="h-3 w-3" />
                    ارسال سراسری
                  </span>
                </div>

                <p className="mt-2 flex items-start gap-1.5 text-[10px] font-semibold leading-5 text-slate-400">
                  <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  هزینه ارسال در مرحله تأیید نهایی محاسبه می‌شود؛ ثبت پیش‌سفارش
                  آزمایشی رایگان است.
                </p>

                <Link
                  href="/checkout"
                  onClick={() => setOpen(false)}
                  className={buttonVariants({
                    variant: "primary",
                    size: "lg",
                    className:
                      "mt-3.5 h-12 w-full rounded-2xl text-[13px] shadow-[0_16px_34px_-16px_rgba(37,99,235,0.8)]",
                  })}
                >
                  ادامه و ثبت پیش‌سفارش
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </footer>
            ) : null}
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
