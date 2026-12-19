"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Layers, Scale } from "lucide-react";

import type { ProductCard as ProductCardType } from "../../lib/types";
import {
  COMPARE_EVENT,
  calcDiscountPercent,
  cn,
  formatPersianNumber,
  formatSpecChip,
  formatToman,
  readCompareSlugs,
  resolveMediaUrl,
  toggleCompareSlug,
} from "../../lib/utils";
import { Badge } from "../ui/Badge";
import { buttonVariants } from "../ui/Button";

export interface ProductCardProps {
  product: ProductCardType;
  className?: string;
}

export function ProductCard({ product, className }: ProductCardProps) {
  const [inCompare, setInCompare] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const sync = () => {
      setInCompare(readCompareSlugs().includes(product.slug));
    };
    sync();
    window.addEventListener(COMPARE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMPARE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [product.slug]);

  const toggleCompare = () => {
    const result = toggleCompareSlug(product.slug);
    setInCompare(result.inCompare);
  };

  const imageSrc = resolveMediaUrl(product.primary_image_url);

  useEffect(() => {
    setImageFailed(false);
  }, [imageSrc]);

  const compareAt =
    typeof product.compare_at_price_toman === "number" &&
    product.compare_at_price_toman > product.min_price_toman
      ? product.compare_at_price_toman
      : null;
  const computedDiscount = calcDiscountPercent(product.min_price_toman, compareAt);
  const discountPercent =
    typeof product.discount_percent === "number" && product.discount_percent > 0
      ? Math.round(product.discount_percent)
      : computedDiscount;

  const specs = (product.key_specs ?? [])
    .map((spec) => formatSpecChip(spec))
    .filter((spec): spec is string => Boolean(spec))
    .slice(0, 3);

  const priceLabel =
    product.min_price_toman > 0 ? formatToman(product.min_price_toman) : "استعلام قیمت";
  const productHref = `/products/${product.slug}`;
  const showImage = Boolean(imageSrc) && !imageFailed;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-[0_18px_40px_-15px_rgba(37,99,235,0.18)]",
        className,
      )}
    >
      {/* Studio product pedestal */}
      <div className="relative m-2.5 mb-0 overflow-hidden rounded-xl border border-slate-200/70 bg-[radial-gradient(circle_at_50%_18%,#ffffff_0%,#f8fafc_46%,#eef2f7_100%)]">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-25 [background-size:16px_16px]" />
        <div className="pointer-events-none absolute inset-x-8 bottom-4 h-6 rounded-[100%] bg-slate-900/10 blur-xl transition-all duration-500 group-hover:bg-blue-600/15" />

        <Link
          href={productHref}
          aria-label={product.title}
          className="relative block aspect-[4/3] w-full"
        >
          {showImage && imageSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageSrc}
              alt={product.title}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="relative h-full w-full object-contain p-5 transition-transform duration-500 ease-out group-hover:scale-[1.045]"
            />
          ) : (
            <span className="relative flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
              <Layers className="h-9 w-9 stroke-[1.4]" />
              <span className="text-[11px] font-medium">تصویر محصول ثبت نشده است</span>
            </span>
          )}
        </Link>

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {product.brand_name ? (
            <Badge
              variant="slate"
              className="max-w-[60%] truncate border-slate-200/80 bg-white/90 px-2.5 py-1 text-[10.5px] font-bold text-slate-700 shadow-sm backdrop-blur-md"
            >
              {product.brand_name}
            </Badge>
          ) : (
            <span />
          )}
          {discountPercent > 0 ? (
            <Badge
              variant="orange"
              className="px-2.5 py-1 text-[10.5px] font-extrabold tabular-nums"
            >
              {formatPersianNumber(discountPercent)}٪ تخفیف
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3.5">
        {specs.length > 0 ? (
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            {specs.map((spec, index) => (
              <span
                key={`${spec}-${index}`}
                className="inline-flex max-w-full items-center truncate rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-[10.5px] font-semibold leading-none text-slate-600 tabular-nums"
              >
                {spec}
              </span>
            ))}
          </div>
        ) : null}

        <Link
          href={productHref}
          className="line-clamp-2 text-[14.5px] font-extrabold leading-7 text-slate-900 transition-colors duration-200 group-hover:text-blue-700"
        >
          {product.title}
        </Link>

        {product.english_title ? (
          <p
            dir="ltr"
            className="mt-1 truncate text-right text-[10.5px] font-medium tracking-wide text-slate-400"
          >
            {product.english_title}
          </p>
        ) : null}

        <div className="mt-3 flex items-center gap-2 text-[11.5px] font-semibold">
          {product.has_stock ? (
            <>
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-emerald-700">موجود و آماده ارسال</span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
              <span className="text-slate-500">ناموجود</span>
            </>
          )}
        </div>

        <div className="mt-3 flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="min-w-0">
            {compareAt ? (
              <div className="mb-0.5 text-[11px] font-medium text-slate-400 line-through tabular-nums">
                {formatToman(compareAt)}
              </div>
            ) : null}
            <div
              className={cn(
                "truncate text-[16px] font-black tracking-tight tabular-nums",
                product.min_price_toman > 0 ? "text-slate-950" : "text-slate-600",
              )}
            >
              {priceLabel}
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-2 pt-0.5">
          <Link
            href={productHref}
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className: "h-10 flex-1 rounded-xl",
            })}
          >
            مشاهده و انتخاب
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={toggleCompare}
            aria-pressed={inCompare}
            aria-label={inCompare ? "حذف از مقایسه" : "افزودن به مقایسه"}
            title={inCompare ? "حذف از مقایسه" : "افزودن به مقایسه"}
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
              inCompare
                ? "border-blue-500/40 bg-blue-50 text-blue-700 shadow-[0_8px_18px_-12px_rgba(37,99,235,0.5)]"
                : "border-slate-200 bg-white text-slate-500 hover:border-blue-400/50 hover:bg-blue-50/60 hover:text-blue-600",
            )}
          >
            <Scale className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
