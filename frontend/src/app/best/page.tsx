import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  CalendarDays,
  ChevronLeft,
  Layers,
  RefreshCw,
  Sparkles,
  Trophy,
} from "lucide-react";

import { JsonLd } from "../../components/seo/JsonLd";
import { getBestOfList } from "../../lib/api";
import { buildBreadcrumbSchema } from "../../lib/seo";
import type { BestOfSummary } from "../../lib/types";
import {
  cn,
  formatPersianDate,
  formatPersianNumber,
  resolveMediaUrl,
} from "../../lib/utils";

export const metadata: Metadata = {
  title: "بهترین انتخاب‌های سخت‌افزاری",
  description:
    "رتبه‌بندی کارشناسی و به‌روز بهترین مانیتورها، حافظه‌ها و پرینترهای بازار با قیمت لحظه‌ای تومانی و موجودی زنده فروشگاه رایا جور.",
  alternates: {
    canonical: "/best",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "رایا جور",
    url: "/best",
    title: "بهترین انتخاب‌های سخت‌افزاری | رایا جور",
    description:
      "رتبه‌بندی کارشناسی و به‌روز بهترین مانیتورها، حافظه‌ها و پرینترهای بازار با قیمت لحظه‌ای تومانی و موجودی زنده فروشگاه رایا جور.",
  },
};

interface BestOfIndexPageProps {
  searchParams: Promise<{
    category?: string | string[];
  }>;
}

function buildBestHref(categorySlug?: string): string {
  return categorySlug ? `/best?category=${encodeURIComponent(categorySlug)}` : "/best";
}

function BestOfCard({ entry }: { entry: BestOfSummary }) {
  const coverSrc = resolveMediaUrl(entry.cover_image_url);
  const updatedLabel =
    formatPersianDate(entry.updated_at) ||
    formatPersianDate(entry.published_at) ||
    "به‌روزرسانی زنده";
  const href = `/best/${entry.slug}`;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_24px_60px_-48px_rgba(15,23,42,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-400/50 hover:shadow-[0_28px_64px_-30px_rgba(37,99,235,0.28)]">
      <Link
        href={href}
        aria-label={entry.title}
        className="relative block aspect-[16/10] overflow-hidden border-b border-slate-200/70 bg-[linear-gradient(135deg,#0F172A_0%,#111C36_55%,#1E3A8A_120%)]"
      >
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={entry.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
          />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-300">
            <Award className="h-10 w-10 stroke-[1.4] text-cyan-300" />
            <span className="text-[11px] font-bold">رتبه‌بندی اختصاصی رایا جور</span>
          </span>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-950/5 to-transparent"
        />

        {entry.category_name ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-2.5 py-1 text-[10px] font-extrabold text-white shadow-[0_10px_20px_-10px_rgba(249,115,22,0.9)]">
            <Sparkles className="h-3 w-3" />
            {entry.category_name}
          </span>
        ) : null}

        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur-md tabular-nums">
          <Trophy className="h-3 w-3 text-orange-300" />
          {formatPersianNumber(entry.item_count)} محصول برتر
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-400">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3 w-3" />
            {updatedLabel}
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1 text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            قیمت زنده فروشگاه
          </span>
        </div>

        <h2 className="mt-2.5 text-[16px] font-black leading-8 tracking-tight text-slate-950 transition-colors group-hover:text-blue-700">
          <Link href={href}>{entry.title}</Link>
        </h2>

        <p className="mt-2 line-clamp-2 text-[11.5px] leading-7 text-slate-500">
          {entry.hero_subtitle}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <Link
            href={href}
            className="text-[11.5px] font-extrabold text-blue-700 transition-colors hover:text-blue-800"
          >
            مشاهده رتبه‌بندی و قیمت‌های زنده
          </Link>
          <Link
            href={href}
            aria-label={`مشاهده ${entry.title}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_22px_-14px_rgba(37,99,235,0.9)] transition-all duration-200 group-hover:brightness-110"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default async function BestOfIndexPage({ searchParams }: BestOfIndexPageProps) {
  const resolved = await searchParams;
  const rawCategory = Array.isArray(resolved.category)
    ? resolved.category[0]
    : resolved.category;
  const selectedCategory = rawCategory?.trim() || undefined;

  const allEntries = await getBestOfList();
  const categoryMap = new Map<string, string>();
  for (const entry of allEntries) {
    if (entry.category_slug && entry.category_name) {
      categoryMap.set(entry.category_slug, entry.category_name);
    }
  }
  const categories = Array.from(categoryMap, ([slug, name]) => ({ slug, name }));

  const entries = selectedCategory
    ? await getBestOfList(selectedCategory)
    : allEntries;

  const totalItems = entries.reduce((sum, entry) => sum + (entry.item_count ?? 0), 0);
  const activeCategoryName = selectedCategory
    ? categories.find((category) => category.slug === selectedCategory)?.name ??
      "دسته‌بندی انتخابی"
    : null;

  return (
    <div dir="rtl" className="pb-16 sm:pb-20">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "خانه", path: "/" },
          { name: "بهترین انتخاب‌ها", path: "/best" },
        ])}
      />
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#0B1220_0%,#111C36_48%,#1E3A8A_115%)] text-white">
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
          className="pointer-events-none absolute -right-20 top-4 h-96 w-96 rounded-full bg-[#2563EB]/35 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
          <nav
            aria-label="مسیر صفحه"
            className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-400"
          >
            <Link href="/" className="transition-colors hover:text-white">
              خانه
            </Link>
            <ChevronLeft className="h-3 w-3 text-slate-600" />
            <span className="text-slate-200">بهترین انتخاب‌ها</span>
          </nav>

          <div className="mt-6 flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1.5 text-[10.5px] font-extrabold text-orange-200 backdrop-blur">
                <Award className="h-3.5 w-3.5 text-orange-300" />
                انتخاب سردبیر رایا جور
              </span>
              <h1 className="mt-4 text-[1.75rem] font-black leading-[1.5] tracking-tight sm:text-[2.3rem]">
                بهترین{" "}
                <span className="bg-[linear-gradient(90deg,#93C5FD_0%,#67E8F9_100%)] bg-clip-text text-transparent">
                  انتخاب‌های سخت‌افزاری
                </span>
              </h1>
              <p className="mt-3 max-w-xl text-[13px] leading-8 text-slate-300">
                رتبه‌بندی کارشناسی‌شده قطعات پرکاربرد بازار؛ مزایا، معایب و نظر
                سردبیر را ببینید و قیمت و موجودی هر محصول را به‌صورت زنده از فروشگاه
                رایا جور دنبال کنید.
              </p>
            </div>

            <div className="grid w-full max-w-md grid-cols-2 gap-3 lg:w-auto">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-cyan-300">
                  <Trophy className="h-4 w-4" />
                </span>
                <div className="mt-3 text-[20px] font-black text-white tabular-nums">
                  {formatPersianNumber(entries.length)}
                </div>
                <div className="mt-0.5 text-[10.5px] font-semibold text-slate-400">
                  رتبه‌بندی منتشرشده
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-emerald-300">
                  <RefreshCw className="h-4 w-4" />
                </span>
                <div className="mt-3 text-[20px] font-black text-white tabular-nums">
                  {formatPersianNumber(totalItems)}
                </div>
                <div className="mt-0.5 text-[10.5px] font-semibold text-slate-400">
                  محصول بررسی‌شده با قیمت زنده
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Category filter pills */}
        <div className="-mt-6 relative z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_24px_56px_-42px_rgba(15,23,42,0.5)] sm:p-3">
          <Link
            href={buildBestHref()}
            className={cn(
              "inline-flex h-10 items-center justify-center rounded-xl px-4 text-[11.5px] font-extrabold transition-all duration-200",
              !selectedCategory
                ? "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_24px_-14px_rgba(37,99,235,0.9)]"
                : "border border-transparent bg-slate-50 text-slate-600 hover:border-blue-200/80 hover:bg-blue-50/60 hover:text-blue-700",
            )}
          >
            همه دسته‌بندی‌ها
          </Link>
          {categories.map((category) => {
            const active = selectedCategory === category.slug;
            return (
              <Link
                key={category.slug}
                href={buildBestHref(category.slug)}
                className={cn(
                  "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[11.5px] font-extrabold transition-all duration-200",
                  active
                    ? "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_24px_-14px_rgba(37,99,235,0.9)]"
                    : "border border-transparent bg-slate-50 text-slate-600 hover:border-blue-200/80 hover:bg-blue-50/60 hover:text-blue-700",
                )}
              >
                {category.name}
              </Link>
            );
          })}
        </div>

        <section className="mt-7" aria-label="فهرست رتبه‌بندی‌ها">
          <div className="mb-4 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-[18px] font-black leading-9 tracking-tight text-slate-950 sm:text-[20px]">
                {activeCategoryName
                  ? `رتبه‌بندی‌های ${activeCategoryName}`
                  : "رتبه‌بندی‌های منتشرشده"}
              </h2>
              <p className="mt-1 text-[11.5px] leading-7 text-slate-500">
                قیمت‌ها، تخفیف‌ها و وضعیت موجودی در صفحه هر رتبه‌بندی به‌صورت زنده
                نمایش داده می‌شوند.
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-500 tabular-nums">
              {formatPersianNumber(entries.length)} رتبه‌بندی
            </span>
          </div>

          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-[28px] border border-dashed border-slate-300/80 bg-slate-50/70 px-5 py-14 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-slate-400">
                <Layers className="h-6 w-6" />
              </span>
              <h3 className="text-[14.5px] font-black text-slate-900">
                {selectedCategory
                  ? "برای این دسته‌بندی هنوز رتبه‌بندی منتشر نشده است"
                  : "هنوز رتبه‌بندی‌ای منتشر نشده است"}
              </h3>
              <p className="max-w-md text-[12px] leading-7 text-slate-500">
                به‌زودی بهترین انتخاب‌های این بخش با بررسی کارشناسی و قیمت زنده
                منتشر می‌شود. در این فاصله می‌توانید از مشاور هوشمند خرید استفاده کنید.
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                {selectedCategory ? (
                  <Link
                    href={buildBestHref()}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-[12px] font-extrabold text-white transition-colors hover:bg-blue-500"
                  >
                    مشاهده همه رتبه‌بندی‌ها
                  </Link>
                ) : null}
                <Link
                  href="/advisor"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-[12px] font-extrabold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-700"
                >
                  مشاور هوشمند خرید
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry) => (
                <BestOfCard key={entry.slug} entry={entry} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-10 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(15,23,42,0.4)] sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-2.5 py-1 text-[10px] font-extrabold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                انتخاب مطمئن‌تر در چند ثانیه
              </span>
              <h2 className="mt-2.5 text-[17px] font-black leading-8 text-slate-950">
                مطمئن نیستید کدام قطعه مناسب نیاز شماست؟
              </h2>
              <p className="mt-1.5 text-[12px] leading-7 text-slate-500">
                مشاور هوشمند رایا جور بر اساس نوع قطعه، کاربری و بودجه تومانی شما،
                بهترین گزینه‌ها را با درصد تطابق و دلیل پیشنهاد مرتب می‌کند.
              </p>
            </div>
            <Link
              href="/advisor"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-5 text-[12.5px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(37,99,235,0.95)] transition-all duration-200 hover:brightness-110"
            >
              شروع مشاور هوشمند
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
