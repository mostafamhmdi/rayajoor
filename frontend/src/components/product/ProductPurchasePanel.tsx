"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Phone,
  Plus,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Truck,
  XCircle,
} from "lucide-react";

import { ApiError, addToCartApi } from "../../lib/api";
import { openCartDrawer } from "../../lib/cart-events";
import type { ProductDetail, ProductVariant } from "../../lib/types";
import {
  COMPARE_EVENT,
  calcDiscountPercent,
  cn,
  formatPersianNumber,
  formatSpecChip,
  formatToman,
  readCompareSlugs,
  toggleCompareSlug,
} from "../../lib/utils";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

export interface ProductPurchasePanelProps {
  product: ProductDetail;
}

type AvailabilityState = "in_stock" | "out_of_stock" | "call_for_price";

function getVariantAvailability(variant: ProductVariant | null | undefined): AvailabilityState {
  if (!variant) return "out_of_stock";
  if (variant.availability_status === "call_for_price") return "call_for_price";
  if (variant.availability_status === "out_of_stock") return "out_of_stock";
  if (variant.availability_status === "in_stock") {
    return variant.stock_quantity > 0 ? "in_stock" : "out_of_stock";
  }
  return variant.stock_quantity > 0 ? "in_stock" : "call_for_price";
}

function pickInitialVariant(variants: ProductVariant[]): ProductVariant | null {
  if (!variants || variants.length === 0) return null;
  const active = variants.filter((variant) => variant.is_active !== false);
  const pool = active.length > 0 ? active : variants;
  return (
    pool.find((variant) => variant.is_default) ??
    pool.find((variant) => getVariantAvailability(variant) === "in_stock") ??
    pool[0]
  );
}

function AvailabilityBadge({ state }: { state: AvailabilityState }) {
  if (state === "in_stock") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3 py-1.5 text-[11.5px] font-bold text-emerald-700">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        موجود و آماده ارسال
      </span>
    );
  }
  if (state === "call_for_price") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-[11.5px] font-bold text-amber-700">
        <Phone className="h-3.5 w-3.5" />
        برای استعلام قیمت تماس بگیرید
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-slate-100/90 px-3 py-1.5 text-[11.5px] font-bold text-slate-500">
      <XCircle className="h-3.5 w-3.5" />
      ناموجود
    </span>
  );
}

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const variants = useMemo(() => product.variants ?? [], [product.variants]);
  const initialVariant = useMemo(() => pickInitialVariant(variants), [variants]);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    initialVariant?.id ?? null,
  );
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [inCompare, setInCompare] = useState(false);
  const confirmationTimer = useRef<number | null>(null);

  const activeVariant = useMemo(
    () =>
      variants.find((variant) => variant.id === selectedVariantId) ??
      initialVariant ??
      null,
    [variants, selectedVariantId, initialVariant],
  );

  const availability = getVariantAvailability(activeVariant);
  const price = activeVariant?.price_toman ?? product.min_price_toman ?? 0;
  const compareAt =
    activeVariant?.compare_at_price_toman &&
    activeVariant.compare_at_price_toman > price
      ? activeVariant.compare_at_price_toman
      : null;
  const computedDiscount = calcDiscountPercent(price, compareAt);
  const discountPercent =
    typeof activeVariant?.discount_percent === "number" && activeVariant.discount_percent > 0
      ? Math.round(activeVariant.discount_percent)
      : computedDiscount;
  const savings = compareAt ? compareAt - price : 0;
  const isCallForPrice = availability === "call_for_price" || price <= 0;
  const isPurchasable = availability === "in_stock" && !isCallForPrice && Boolean(activeVariant);
  const maxQuantity = Math.max(1, activeVariant?.stock_quantity ?? 1);
  const activeSku = activeVariant?.sku ?? "";

  const specs = useMemo(
    () =>
      (product.key_specs ?? [])
        .map((spec) => formatSpecChip(spec))
        .filter((spec): spec is string => Boolean(spec))
        .slice(0, 6),
    [product.key_specs],
  );

  useEffect(() => {
    setQuantity(1);
    setAddedMessage(null);
    setCartError(null);
  }, [product.id, selectedVariantId]);

  useEffect(() => {
    if (quantity > maxQuantity) setQuantity(maxQuantity);
  }, [quantity, maxQuantity]);

  useEffect(() => {
    const syncCompare = () => setInCompare(readCompareSlugs().includes(product.slug));
    syncCompare();
    window.addEventListener(COMPARE_EVENT, syncCompare);
    window.addEventListener("storage", syncCompare);
    return () => {
      window.removeEventListener(COMPARE_EVENT, syncCompare);
      window.removeEventListener("storage", syncCompare);
    };
  }, [product.slug]);

  useEffect(
    () => () => {
      if (confirmationTimer.current !== null) {
        window.clearTimeout(confirmationTimer.current);
      }
    },
    [],
  );

  const handleSelectVariant = (variant: ProductVariant) => {
    if (variant.id === selectedVariantId) return;
    setSelectedVariantId(variant.id);
  };

  const handleAddToCart = async () => {
    if (!activeVariant || !isPurchasable || isAdding) return;
    setIsAdding(true);
    setCartError(null);
    setAddedMessage(null);
    try {
      const cart = await addToCartApi(activeVariant.id, quantity);
      const count = Math.max(0, Math.round(Number(cart?.items_count ?? 0)));
      setAddedMessage(
        count > 0
          ? `به سبد خرید اضافه شد (${formatPersianNumber(count)} قلم در سبد خرید)`
          : "به سبد خرید اضافه شد",
      );
      if (confirmationTimer.current !== null) {
        window.clearTimeout(confirmationTimer.current);
      }
      confirmationTimer.current = window.setTimeout(() => {
        setAddedMessage(null);
      }, 4500);
    } catch (error) {
      const message =
        error instanceof ApiError && error.detail
          ? error.detail
          : error instanceof Error && error.message
            ? error.message
            : "افزودن به سبد خرید ناموفق بود؛ لطفاً دوباره تلاش کنید.";
      setCartError(message);
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleCompare = () => {
    const result = toggleCompareSlug(product.slug);
    setInCompare(result.inCompare);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Identity */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {product.brand?.slug ? (
            <a
              href={`/products?brand=${encodeURIComponent(product.brand.slug)}`}
              className="inline-flex items-center rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-[11px] font-bold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100/80"
            >
              {product.brand.name}
            </a>
          ) : product.brand_name ? (
            <Badge variant="cobalt">{product.brand_name}</Badge>
          ) : null}
          {product.category?.slug ? (
            <a
              href={`/category/${product.category.slug}`}
              className="inline-flex items-center rounded-full border border-slate-200/90 bg-white px-3 py-1 text-[11px] font-bold text-slate-600 transition-colors hover:border-blue-300/70 hover:text-blue-700"
            >
              {product.category.name}
            </a>
          ) : product.category_name ? (
            <Badge variant="default">{product.category_name}</Badge>
          ) : null}
        </div>

        <h1 className="mt-4 text-[23px] font-black leading-[1.55] tracking-tight text-slate-950 sm:text-[28px]">
          {product.title}
        </h1>

        {product.english_title ? (
          <p
            dir="ltr"
            className="mt-1.5 text-right text-[12px] font-medium tracking-wide text-slate-400"
          >
            {product.english_title}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-slate-500">
          {activeSku ? (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              کد کالا:
              <span dir="ltr" className="font-bold text-slate-700">
                {activeSku}
              </span>
            </span>
          ) : null}
          <AvailabilityBadge state={availability} />
        </div>

        {(product.usage_tags ?? []).length > 0 ? (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {product.usage_tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Key specs micro-grid */}
      {specs.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2.5">
          {specs.map((spec, index) => (
            <div
              key={`${spec}-${index}`}
              className="flex items-center gap-2 rounded-xl border border-white/90 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 shadow-[0_6px_16px_-14px_rgba(15,23,42,0.4)]"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span className="truncate tabular-nums">{spec}</span>
            </div>
          ))}
        </div>
      ) : null}

      {/* Variant selector cards */}
      {variants.length > 1 ? (
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[12px] font-extrabold text-slate-800">انتخاب نسخه / پیکربندی</span>
            <span className="text-[10.5px] font-medium text-slate-400 tabular-nums">
              {formatPersianNumber(variants.length)} گزینه
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="انتخاب نسخه محصول"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            {variants.map((variant) => {
              const variantState = getVariantAvailability(variant);
              const selected = variant.id === activeVariant?.id;
              const variantPrice = variant.price_toman ?? 0;
              return (
                <button
                  key={variant.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={variant.is_active === false}
                  onClick={() => handleSelectVariant(variant)}
                  className={cn(
                    "group relative flex flex-col gap-1.5 rounded-2xl border px-3.5 py-3 text-right transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45",
                    selected
                      ? "border-blue-500/70 bg-blue-50/60 shadow-[0_14px_30px_-22px_rgba(37,99,235,0.75)] ring-2 ring-blue-500/15"
                      : "border-slate-200/90 bg-white hover:border-blue-400/50 hover:bg-slate-50/70",
                  )}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        "line-clamp-2 text-[12px] font-extrabold leading-6",
                        selected ? "text-blue-900" : "text-slate-800",
                      )}
                    >
                      {variant.title || "نسخه استاندارد"}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
                        selected
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-300 bg-white text-transparent",
                      )}
                    >
                      {selected ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-[11.5px] font-black tabular-nums",
                        variantPrice > 0 ? "text-slate-950" : "text-amber-700",
                      )}
                    >
                      {variantPrice > 0 ? formatToman(variantPrice) : "استعلام قیمت"}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-[10px] font-bold",
                        variantState === "in_stock"
                          ? "text-emerald-700"
                          : variantState === "call_for_price"
                            ? "text-amber-700"
                            : "text-slate-400",
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          variantState === "in_stock"
                            ? "bg-emerald-500"
                            : variantState === "call_for_price"
                              ? "bg-amber-500"
                              : "bg-slate-300",
                        )}
                      />
                      {variantState === "in_stock"
                        ? "موجود"
                        : variantState === "call_for_price"
                          ? "تماس بگیرید"
                          : "ناموجود"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Purchase box */}
      <div className="relative overflow-hidden rounded-[22px] border border-slate-200/90 bg-white p-5 shadow-[0_24px_60px_-46px_rgba(15,23,42,0.55)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-blue-100/50 blur-2xl"
        />

        <div className="relative">
          {isCallForPrice ? (
            <div>
              <span className="block text-[10.5px] font-semibold text-slate-400">
                قیمت این نسخه
              </span>
              <span className="mt-1 block text-[18px] font-black leading-8 text-amber-700">
                برای استعلام قیمت تماس بگیرید
              </span>
              <p className="mt-1.5 text-[11px] leading-6 text-slate-500">
                قیمت این نسخه به‌صورت لحظه‌ای ثبت نشده است؛ کارشناسان رایا جور قیمت دقیق و زمان
                تحویل را اعلام می‌کنند.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-[10.5px] font-semibold text-slate-400">
                  قیمت نهایی
                </span>
                <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                  <span className="text-[25px] font-black tracking-tight text-slate-950 tabular-nums sm:text-[28px]">
                    {formatToman(price)}
                  </span>
                  {discountPercent > 0 ? (
                    <Badge
                      variant="orange"
                      className="translate-y-[-3px] px-2.5 py-1 text-[10.5px] font-extrabold tabular-nums"
                    >
                      {formatPersianNumber(discountPercent)}٪ تخفیف
                    </Badge>
                  ) : null}
                </div>
              </div>

              {compareAt && savings > 0 ? (
                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-3 py-2 text-left">
                  <span className="block text-[10px] font-semibold text-slate-400 line-through tabular-nums">
                    {formatToman(compareAt)}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-extrabold text-emerald-700 tabular-nums">
                    سود شما: {formatToman(savings)}
                  </span>
                </div>
              ) : null}
            </div>
          )}

          {/* Quantity + Add to cart */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <div className="flex h-12 items-center justify-between rounded-2xl border border-slate-200/90 bg-slate-50/70 px-1.5 sm:w-[132px]">
              <button
                type="button"
                aria-label="افزایش تعداد"
                onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
                disabled={!isPurchasable || quantity >= maxQuantity}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-white hover:text-blue-700 disabled:pointer-events-none disabled:opacity-35"
              >
                <Plus className="h-4 w-4" />
              </button>
              <span
                aria-live="polite"
                className="min-w-[2rem] text-center text-[15px] font-black text-slate-900 tabular-nums"
              >
                {formatPersianNumber(quantity)}
              </span>
              <button
                type="button"
                aria-label="کاهش تعداد"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={!isPurchasable || quantity <= 1}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-white hover:text-blue-700 disabled:pointer-events-none disabled:opacity-35"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleAddToCart}
              disabled={!isPurchasable || isAdding}
              className="h-12 flex-1 rounded-2xl text-[13.5px] shadow-[0_16px_34px_-16px_rgba(37,99,235,0.8)]"
            >
              {isAdding ? (
                <>
                  <Loader2 className="h-[18px] w-[18px] animate-spin" />
                  در حال افزودن…
                </>
              ) : availability === "out_of_stock" ? (
                <>
                  <XCircle className="h-[18px] w-[18px]" />
                  ناموجود
                </>
              ) : isCallForPrice ? (
                <>
                  <Phone className="h-[18px] w-[18px]" />
                  تماس برای استعلام قیمت
                </>
              ) : (
                <>
                  <ShoppingCart className="h-[18px] w-[18px]" />
                  افزودن به سبد خرید
                </>
              )}
            </Button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleToggleCompare}
              aria-pressed={inCompare}
              className={cn(
                "h-10 flex-1 rounded-xl text-[12px] sm:flex-none sm:px-4",
                inCompare &&
                  "border-blue-500/40 bg-blue-50 text-blue-700 hover:border-blue-500/50 hover:bg-blue-50 hover:text-blue-800",
              )}
            >
              <Scale className="h-4 w-4" />
              {inCompare ? "در لیست مقایسه است" : "افزودن به مقایسه"}
            </Button>
            {availability === "in_stock" && activeVariant ? (
              <span className="text-[10.5px] font-semibold text-slate-400 tabular-nums">
                حداکثر {formatPersianNumber(maxQuantity)} عدد در انبار
              </span>
            ) : null}
          </div>

          {/* Add-to-cart feedback */}
          <AnimatePresence initial={false}>
            {addedMessage ? (
              <motion.div
                key="cart-success"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role="status"
                className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/90 px-3.5 py-2.5 text-[11.5px] font-bold text-emerald-700"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {addedMessage}
                </span>
                <button
                  type="button"
                  onClick={() => openCartDrawer()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/80 bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-emerald-700 shadow-sm transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-offset-1"
                >
                  مشاهده سبد خرید
                  <ShoppingCart className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ) : null}
            {cartError ? (
              <motion.div
                key="cart-error"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role="alert"
                className="mt-3.5 flex items-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/90 px-3.5 py-2.5 text-[11.5px] font-bold text-rose-700"
              >
                <XCircle className="h-4 w-4 shrink-0" />
                {cartError}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* Assurance strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { icon: ShieldCheck, label: "گارانتی اصالت کالا", tone: "text-emerald-600 bg-emerald-50 border-emerald-200/70" },
          { icon: Truck, label: "ارسال سریع و مطمئن", tone: "text-cyan-600 bg-cyan-50 border-cyan-200/70" },
          { icon: CreditCard, label: "پرداخت امن", tone: "text-blue-600 bg-blue-50 border-blue-200/70" },
          { icon: BadgeCheck, label: "تضمین بهترین قیمت", tone: "text-amber-600 bg-amber-50 border-amber-200/70" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-2.5 py-3 text-center"
            >
              <span
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-xl border",
                  item.tone,
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-[10.5px] font-bold leading-5 text-slate-600">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
