import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  Layers,
  Minus,
  MinusCircle,
  Quote,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trophy,
} from "lucide-react";

import { CompareToggleButton } from "../../../components/editorial/CompareToggleButton";
import { FaqAccordion } from "../../../components/editorial/FaqAccordion";
import { JsonLd } from "../../../components/seo/JsonLd";
import { MarkdownContent } from "../../../components/ui/MarkdownContent";
import { getBestOfDetail } from "../../../lib/api";
import {
  buildBestOfItemListSchema,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildSeoRobots,
  resolveAbsoluteAssetUrl,
} from "../../../lib/seo";
import type { BestOfItem, BestOfItemProduct } from "../../../lib/types";
import {
  calcDiscountPercent,
  cn,
  formatPersianDate,
  formatPersianNumber,
  formatToman,
  resolveMediaUrl,
} from "../../../lib/utils";

interface BestOfDetailPageProps {
  params: Promise<{ slug: string }>;
}

function getProductAvailability(product: BestOfItemProduct) {
  const price =
    product.price_toman > 0 ? product.price_toman : product.min_price_toman;
  const callForPrice =
    product.availability_status === "call_for_price" || price <= 0;
  const inStock =
    !callForPrice &&
    product.has_stock &&
    product.availability_status === "in_stock";
  return { price, callForPrice, inStock };
}

function getStockDisplay(availability: ReturnType<typeof getProductAvailability>) {
  if (availability.inStock) {
    return {
      text: "موجود و آماده ارسال",
      dot: "bg-emerald-500",
      textClass: "text-emerald-700",
    };
  }
  if (availability.callForPrice) {
    return {
      text: "استعلام قیمت با فروشنده",
      dot: "bg-amber-500",
      textClass: "text-amber-700",
    };
  }
  return {
    text: "ناموجود",
    dot: "bg-slate-300",
    textClass: "text-slate-500",
  };
}

function rankCircleClass(index: number): string {
  if (index === 0) {
    return "bg-[linear-gradient(135deg,#F97316_0%,#EA580C_100%)] text-white shadow-[0_12px_24px_-12px_rgba(249,115,22,0.85)]";
  }
  if (index === 1) {
    return "bg-[linear-gradient(135deg,#1E293B_0%,#0F172A_100%)] text-white shadow-[0_12px_24px_-12px_rgba(15,23,42,0.8)]";
  }
  if (index === 2) {
    return "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_24px_-12px_rgba(37,99,235,0.85)]";
  }
  return "border border-slate-200 bg-slate-100 text-slate-600";
}

export async function generateMetadata({
  params,
}: BestOfDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getBestOfDetail(slug);
  if (!detail) {
    return { title: "رتبه‌بندی پیدا نشد" };
  }

  const seo = detail.seo;
  const title = seo?.meta_title?.trim() || detail.title;
  const description = seo?.meta_description?.trim() || detail.hero_subtitle;
  const canonical = seo?.canonical_url?.trim() || `/best/${detail.slug}`;
  const ogImage = resolveAbsoluteAssetUrl(
    seo?.og_image_url || detail.cover_image_url,
  );
  const robots = buildSeoRobots(seo);

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    ...(robots ? { robots } : {}),
    openGraph: {
      type: "article",
      locale: "fa_IR",
      siteName: "رایا جور",
      url: canonical,
      title,
      description,
      ...(ogImage
        ? { images: [{ url: ogImage, width: 1200, height: 630, alt: detail.title }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

function BestOfShowcaseCard({
  item,
  index,
}: {
  item: BestOfItem;
  index: number;
}) {
  const product = item.product;
  const availability = getProductAvailability(product);
  const stock = getStockDisplay(availability);
  const compareAt =
    product.compare_at_price_toman &&
    product.compare_at_price_toman > availability.price
      ? product.compare_at_price_toman
      : null;
  const discountPercent = calcDiscountPercent(availability.price, compareAt);
  const imageSrc = resolveMediaUrl(product.image_url);
  const href = `/products/${product.slug}`;
  const featured = index === 0;

  return (
    <article
      id={`rank-${item.rank}`}
      className="scroll-mt-28 overflow-hidden rounded-[30px] border border-slate-200/80 bg-white shadow-[0_28px_70px_-52px_rgba(15,23,42,0.5)]"
    >
      <div className="grid lg:grid-cols-12">
        {/* Visual side */}
        <div className="relative border-b border-slate-200/70 bg-[radial-gradient(circle_at_50%_12%,#ffffff_0%,#f8fafc_48%,#eef2f7_100%)] p-5 sm:p-6 lg:col-span-5 lg:border-b-0 lg:border-l lg:border-slate-200/70 lg:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid opacity-20 [background-size:18px_18px]"
          />

          <div className="relative flex items-center justify-between gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-[12px] font-black tabular-nums",
                rankCircleClass(index),
              )}
            >
              <span className="text-[10px] font-bold opacity-80">رتبه</span>
              {formatPersianNumber(item.rank)}
            </span>
            <span
              className={cn(
                "inline-flex max-w-[64%] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-extrabold",
                featured
                  ? "border-orange-200/80 bg-orange-50 text-orange-700"
                  : "border-blue-200/80 bg-blue-50 text-blue-700",
              )}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.badge_label}</span>
            </span>
          </div>

          <Link
            href={href}
            aria-label={product.title}
            className="group relative mt-4 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-3xl border border-slate-200/70 bg-white/70 p-5 shadow-inner"
          >
            {imageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageSrc}
                alt={product.title}
                loading="lazy"
                className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
            ) : (
              <span className="flex flex-col items-center gap-2 text-slate-400">
                <Layers className="h-10 w-10 stroke-[1.4]" />
                <span className="text-[11px] font-medium">تصویر محصول ثبت نشده است</span>
              </span>
            )}
          </Link>

          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2">
            {product.brand_name ? (
              <span className="inline-flex items-center rounded-full border border-slate-200/80 bg-white/90 px-3 py-1 text-[10.5px] font-bold text-slate-700 shadow-sm backdrop-blur">
                {product.brand_name}
              </span>
            ) : (
              <span />
            )}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 text-[10.5px] font-bold shadow-sm backdrop-blur",
                stock.textClass,
              )}
            >
              <span className={cn("h-2 w-2 rounded-full", stock.dot)} />
              {stock.text}
            </span>
          </div>

          {product.variant_title ? (
            <p className="relative mt-3 flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-2.5 text-[10.5px] font-bold text-slate-600 backdrop-blur">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-blue-600" />
              نسخه فعال: {product.variant_title}
            </p>
          ) : null}
        </div>

        {/* Content side */}
        <div className="flex flex-col p-5 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-400">
            {product.category_name ? <span>{product.category_name}</span> : null}
            {product.english_title ? (
              <>
                <span className="text-slate-300">•</span>
                <span dir="ltr" className="truncate tracking-wide">
                  {product.english_title}
                </span>
              </>
            ) : null}
          </div>

          <h3 className="mt-2 text-[18px] font-black leading-9 tracking-tight text-slate-950 sm:text-[21px]">
            <Link href={href} className="transition-colors hover:text-blue-700">
              {product.title}
            </Link>
          </h3>

          {product.short_description ? (
            <p className="mt-2 text-[12px] leading-7 text-slate-500">
              {product.short_description}
            </p>
          ) : null}

          {/* Live price */}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div>
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                قیمت لحظه‌ای فروشگاه
              </span>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span
                  className={cn(
                    "text-[21px] font-black tracking-tight tabular-nums sm:text-[24px]",
                    availability.callForPrice ? "text-slate-600" : "text-slate-950",
                  )}
                >
                  {availability.callForPrice
                    ? "استعلام قیمت"
                    : formatToman(availability.price)}
                </span>
                {compareAt ? (
                  <span className="text-[12px] font-medium text-slate-400 line-through tabular-nums">
                    {formatToman(compareAt)}
                  </span>
                ) : null}
                {discountPercent > 0 ? (
                  <span className="rounded-full border border-orange-200/80 bg-orange-50 px-2 py-0.5 text-[10px] font-extrabold text-orange-700 tabular-nums">
                    {formatPersianNumber(discountPercent)}٪ تخفیف
                  </span>
                ) : null}
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-500">
              <RefreshCw className="h-3 w-3 text-blue-500" />
              همگام با موجودی انبار
            </span>
          </div>

          {/* Editor verdict */}
          {item.editor_verdict ? (
            <div className="relative mt-4 overflow-hidden rounded-2xl border border-blue-200/70 bg-blue-50/50 p-4 pr-5">
              <span
                aria-hidden="true"
                className="absolute inset-y-3 right-0 w-1 rounded-full bg-[linear-gradient(180deg,#2563EB_0%,#06B6D4_100%)]"
              />
              <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-blue-700">
                <Quote className="h-3.5 w-3.5" />
                نظر سردبیر رایا جور
              </div>
              <p className="mt-2 text-[12px] font-semibold leading-8 text-slate-700">
                {item.editor_verdict}
              </p>
            </div>
          ) : null}

          {/* Pros & Cons */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
              <h4 className="flex items-center gap-1.5 text-[11.5px] font-extrabold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                نقاط قوت
              </h4>
              {item.pros.length > 0 ? (
                <ul className="mt-2.5 space-y-2">
                  {item.pros.map((pro, proIndex) => (
                    <li
                      key={`${pro}-${proIndex}`}
                      className="flex items-start gap-2 text-[11.5px] leading-7 text-slate-700"
                    >
                      <span className="mt-1.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      <span>{pro}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 text-[11.5px] text-slate-400">موردی ثبت نشده است.</p>
              )}
            </div>

            <div className="rounded-2xl border border-orange-200/70 bg-orange-50/30 p-4">
              <h4 className="flex items-center gap-1.5 text-[11.5px] font-extrabold text-orange-800">
                <MinusCircle className="h-4 w-4 text-orange-500" />
                نقاط ضعف
              </h4>
              {item.cons.length > 0 ? (
                <ul className="mt-2.5 space-y-2">
                  {item.cons.map((con, conIndex) => (
                    <li
                      key={`${con}-${conIndex}`}
                      className="flex items-start gap-2 text-[11.5px] leading-7 text-slate-700"
                    >
                      <span className="mt-1.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                        <Minus className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 text-[11.5px] text-slate-400">موردی ثبت نشده است.</p>
              )}
            </div>
          </div>

          {/* CTAs */}
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Link
              href={href}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-5 text-[12.5px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(37,99,235,0.95)] transition-all duration-200 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2"
            >
              <ShoppingCart className="h-4 w-4" />
              مشاهده و خرید از رایا جور
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <CompareToggleButton
              slug={product.slug}
              productTitle={product.title}
              className="h-12 px-5 sm:w-auto"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export default async function BestOfDetailPage({ params }: BestOfDetailPageProps) {
  const { slug } = await params;
  const detail = await getBestOfDetail(slug);

  if (!detail) notFound();

  const items = [...detail.items].sort((a, b) => a.rank - b.rank);
  const coverSrc = resolveMediaUrl(detail.cover_image_url);
  const updatedLabel =
    formatPersianDate(detail.updated_at) || formatPersianDate(detail.published_at);
  const hasIntro = Boolean(detail.intro_markdown?.trim());
  const hasBuyingGuide = Boolean(detail.buying_guide_markdown?.trim());
  const hasFaq = (detail.faq ?? []).length > 0;
  const faqSchema = buildFaqSchema(detail.faq);
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "خانه", path: "/" },
    { name: "بهترین انتخاب‌ها", path: "/best" },
    { name: detail.title, path: `/best/${detail.slug}` },
  ]);

  return (
    <div dir="rtl" className="mx-auto max-w-7xl px-4 py-6 pb-16 sm:px-6 sm:py-8 sm:pb-20 lg:px-8">
      <JsonLd data={buildBestOfItemListSchema(detail)} />
      {faqSchema ? <JsonLd data={faqSchema} /> : null}
      <JsonLd data={breadcrumbSchema} />
      {/* Breadcrumb */}
      <nav
        aria-label="مسیر صفحه"
        className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-slate-500"
      >
        <Link href="/" className="transition-colors hover:text-blue-700">
          خانه
        </Link>
        <ChevronLeft className="h-3 w-3 text-slate-300" />
        <Link href="/best" className="transition-colors hover:text-blue-700">
          بهترین انتخاب‌ها
        </Link>
        <ChevronLeft className="h-3 w-3 text-slate-300" />
        <span className="line-clamp-1 max-w-[60vw] text-slate-800 sm:max-w-md">
          {detail.title}
        </span>
      </nav>

      {/* Editorial hero */}
      <section className="relative mt-4 overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#0B1220_0%,#111C36_50%,#1E3A8A_120%)] text-white shadow-[0_40px_90px_-56px_rgba(15,23,42,0.85)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid opacity-[0.18] [background-size:22px_22px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#06B6D4]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-10 h-96 w-96 rounded-full bg-[#2563EB]/35 blur-3xl"
        />

        <div className="relative grid gap-7 p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:p-10">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1.5 text-[10.5px] font-extrabold text-orange-200 backdrop-blur">
                <Trophy className="h-3.5 w-3.5 text-orange-300" />
                انتخاب سردبیر رایا جور
              </span>
              {detail.category_name ? (
                <Link
                  href={
                    detail.category_slug
                      ? `/best?category=${encodeURIComponent(detail.category_slug)}`
                      : "/best"
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10.5px] font-bold text-slate-200 backdrop-blur transition-colors hover:border-white/30 hover:text-white"
                >
                  {detail.category_name}
                </Link>
              ) : null}
            </div>

            <h1 className="mt-4 text-[1.75rem] font-black leading-[1.55] tracking-tight sm:text-[2.25rem]">
              {detail.title}
            </h1>
            <p className="mt-3 max-w-2xl text-[13px] leading-8 text-slate-300 sm:text-[13.5px]">
              {detail.hero_subtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[10.5px] font-extrabold text-emerald-200 backdrop-blur">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                </span>
                به‌روزرسانی قیمت‌ها: زنده از فروشگاه
              </span>
              {updatedLabel ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10.5px] font-bold text-slate-200 backdrop-blur tabular-nums">
                  <CalendarDays className="h-3.5 w-3.5 text-blue-200" />
                  آخرین به‌روزرسانی: {updatedLabel}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10.5px] font-bold text-slate-200 backdrop-blur tabular-nums">
                <Award className="h-3.5 w-3.5 text-orange-300" />
                {formatPersianNumber(items.length)} محصول در رتبه‌بندی
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-white/[0.06] p-2.5 shadow-2xl backdrop-blur">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[20px] bg-[#0F172A]">
                {coverSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverSrc}
                    alt={detail.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#0F172A_0%,#111C36_55%,#1E3A8A_120%)] text-slate-300">
                    <Award className="h-10 w-10 text-cyan-300" />
                    <span className="text-[11px] font-bold">راهنمای خرید کارشناسی</span>
                  </span>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent"
                />
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur-md">
                  <Sparkles className="h-3 w-3 text-orange-300" />
                  انتخاب‌شده توسط تیم فنی رایا جور
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick summary comparison table */}
      <section
        aria-label="مقایسه سریع محصولات برتر"
        className="mt-6 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_26px_64px_-50px_rgba(15,23,42,0.5)]"
      >
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="flex items-center gap-2 text-[15.5px] font-black text-slate-950">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50 text-blue-600">
                <Award className="h-4 w-4" />
              </span>
              مقایسه سریع بهترین انتخاب‌ها
            </h2>
            <p className="mt-1.5 pr-10 text-[10.5px] leading-6 text-slate-500">
              رتبه، قیمت لحظه‌ای تومانی و موجودی زنده همه گزینه‌ها در یک نگاه
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-extrabold text-emerald-700">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            قیمت‌ها و موجودی زنده است
          </span>
        </div>

        {items.length === 0 ? (
          <div className="px-5 py-10 text-center text-[12px] font-bold text-slate-500">
            هنوز محصولی برای این رتبه‌بندی ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-separate border-spacing-0 text-right">
              <thead>
                <tr className="bg-slate-50/80">
                  <th
                    scope="col"
                    className="w-16 border-b border-slate-200/80 px-4 py-3 text-center text-[10.5px] font-extrabold text-slate-500"
                  >
                    رتبه
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200/80 px-4 py-3 text-[10.5px] font-extrabold text-slate-500"
                  >
                    نشان تحریریه
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200/80 px-4 py-3 text-[10.5px] font-extrabold text-slate-500"
                  >
                    محصول
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200/80 px-4 py-3 text-[10.5px] font-extrabold text-slate-500"
                  >
                    قیمت لحظه‌ای
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200/80 px-4 py-3 text-[10.5px] font-extrabold text-slate-500"
                  >
                    موجودی
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200/80 px-4 py-3 text-[10.5px] font-extrabold text-slate-500"
                  >
                    اقدام
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const product = item.product;
                  const availability = getProductAvailability(product);
                  const stock = getStockDisplay(availability);
                  const compareAt =
                    product.compare_at_price_toman &&
                    product.compare_at_price_toman > availability.price
                      ? product.compare_at_price_toman
                      : null;
                  const discountPercent = calcDiscountPercent(
                    availability.price,
                    compareAt,
                  );
                  const lastRow = index === items.length - 1;
                  const cellBorder = lastRow ? "" : "border-b border-slate-100";

                  return (
                    <tr
                      key={product.slug}
                      className="transition-colors hover:bg-blue-50/30"
                    >
                      <td className={cn("px-4 py-3.5 text-center", cellBorder)}>
                        <span
                          className={cn(
                            "inline-flex h-8 w-8 items-center justify-center rounded-xl text-[11.5px] font-black tabular-nums",
                            rankCircleClass(index),
                          )}
                        >
                          {formatPersianNumber(item.rank)}
                        </span>
                      </td>
                      <td className={cn("px-4 py-3.5 align-middle", cellBorder)}>
                        <span
                          className={cn(
                            "inline-flex max-w-[170px] items-center rounded-full border px-2.5 py-1 text-[10px] font-extrabold",
                            index === 0
                              ? "border-orange-200/80 bg-orange-50 text-orange-700"
                              : "border-blue-200/80 bg-blue-50 text-blue-700",
                          )}
                        >
                          <span className="truncate">{item.badge_label}</span>
                        </span>
                      </td>
                      <td className={cn("px-4 py-3.5 align-middle", cellBorder)}>
                        <Link
                          href={`/products/${product.slug}`}
                          className="line-clamp-2 max-w-[280px] text-[12px] font-extrabold leading-6 text-slate-950 transition-colors hover:text-blue-700"
                        >
                          {product.title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                          {product.brand_name ? <span>{product.brand_name}</span> : null}
                          {product.variant_title ? (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="line-clamp-1 max-w-[190px]">
                                {product.variant_title}
                              </span>
                            </>
                          ) : null}
                        </div>
                      </td>
                      <td className={cn("px-4 py-3.5 align-middle", cellBorder)}>
                        <div className="text-[13px] font-black text-slate-950 tabular-nums">
                          {availability.callForPrice
                            ? "استعلام قیمت"
                            : formatToman(availability.price)}
                        </div>
                        {compareAt || discountPercent > 0 ? (
                          <div className="mt-0.5 flex items-center gap-1.5">
                            {compareAt ? (
                              <span className="text-[10.5px] font-medium text-slate-400 line-through tabular-nums">
                                {formatToman(compareAt)}
                              </span>
                            ) : null}
                            {discountPercent > 0 ? (
                              <span className="rounded-full bg-orange-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-orange-700 tabular-nums">
                                {formatPersianNumber(discountPercent)}٪
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </td>
                      <td className={cn("px-4 py-3.5 align-middle", cellBorder)}>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 whitespace-nowrap text-[10.5px] font-bold",
                            stock.textClass,
                          )}
                        >
                          <span className={cn("h-2 w-2 rounded-full", stock.dot)} />
                          {stock.text}
                        </span>
                      </td>
                      <td className={cn("px-4 py-3.5 align-middle", cellBorder)}>
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <Link
                            href={`/products/${product.slug}`}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-3 text-[10.5px] font-extrabold text-white shadow-[0_12px_22px_-16px_rgba(37,99,235,0.9)] transition-all hover:brightness-110"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            خرید
                          </Link>
                          <a
                            href={`#rank-${item.rank}`}
                            className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white px-3 text-[10.5px] font-extrabold text-slate-600 transition-colors hover:border-blue-300/80 hover:bg-blue-50/60 hover:text-blue-700"
                          >
                            جزئیات
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Intro */}
      {hasIntro ? (
        <section className="mt-6 rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(15,23,42,0.4)] sm:p-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-1 text-[10px] font-extrabold text-orange-700">
            <Sparkles className="h-3.5 w-3.5" />
            مقدمه تحریریه
          </span>
          <div className="mt-4">
            <MarkdownContent content={detail.intro_markdown} />
          </div>
        </section>
      ) : null}

      {/* Ranked showcase */}
      <section className="mt-9" aria-label="رتبه‌بندی کامل محصولات">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-2.5 py-1 text-[10px] font-extrabold text-blue-700">
              <Award className="h-3.5 w-3.5" />
              بررسی رتبه‌به‌رتبه
            </span>
            <h2 className="mt-2.5 text-[19px] font-black leading-9 tracking-tight text-slate-950 sm:text-[22px]">
              کدام محصول برای شما مناسب‌تر است؟
            </h2>
            <p className="mt-1.5 text-[11.5px] leading-7 text-slate-500">
              قیمت، موجودی، نقاط قوت و ضعف و نظر سردبیر برای هر گزینه به‌صورت زنده
              از فروشگاه رایا جور به‌روزرسانی می‌شود.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-slate-500 tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {formatPersianNumber(items.length)} گزینه بررسی‌شده
          </span>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed border-slate-300/80 bg-slate-50/70 px-5 py-12 text-center">
            <Trophy className="h-7 w-7 text-slate-300" />
            <p className="text-[12.5px] font-bold text-slate-600">
              هنوز محصولی به این رتبه‌بندی اضافه نشده است.
            </p>
            <Link
              href="/best"
              className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-[11.5px] font-extrabold text-white transition-colors hover:bg-blue-500"
            >
              مشاهده سایر رتبه‌بندی‌ها
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {items.map((item, index) => (
              <BestOfShowcaseCard
                key={`${item.rank}-${item.product.slug}`}
                item={item}
                index={index}
              />
            ))}
          </div>
        )}
      </section>

      {/* Buying guide */}
      {hasBuyingGuide ? (
        <section className="mt-8 rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(15,23,42,0.4)] sm:p-7">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-blue-200/80 bg-blue-50 text-blue-600">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[18px] font-black leading-8 tracking-tight text-slate-950">
                راهنمای خرید و نکات مهم
              </h2>
              <p className="mt-0.5 text-[11px] leading-6 text-slate-500">
                معیارهای کلیدی انتخاب را قبل از نهایی کردن خرید مرور کنید
              </p>
            </div>
          </div>
          <MarkdownContent content={detail.buying_guide_markdown} />
        </section>
      ) : null}

      {/* FAQ */}
      {hasFaq ? (
        <div className="mt-8">
          <FaqAccordion
            items={detail.faq}
            title="پرسش‌های متداول درباره این انتخاب‌ها"
            subtitle="پاسخ پرتکرارترین سوال‌های خریداران پیش از انتخاب"
          />
        </div>
      ) : null}

      {/* Bottom navigation */}
      <div className="mt-9 flex flex-col gap-4 rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(15,23,42,0.4)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-200/80 bg-blue-50 text-blue-600">
            <Trophy className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[13px] font-extrabold text-slate-900">
              می‌خواهید همین گزینه‌ها را کنار هم مقایسه کنید؟
            </p>
            <p className="mt-1 text-[11px] leading-6 text-slate-500">
              محصولات دلخواه را به لیست مقایسه اضافه کنید یا سایر رتبه‌بندی‌های
              تحریریه رایا جور را ببینید.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/compare"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 text-[12px] font-extrabold text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700"
          >
            مقایسه محصولات
          </Link>
          <Link
            href="/best"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-5 text-[12px] font-extrabold text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.9)] transition-all hover:brightness-110"
          >
            همه رتبه‌بندی‌ها
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
