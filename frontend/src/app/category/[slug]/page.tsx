import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  Cpu,
  HardDrive,
  Layers,
  Monitor,
  Printer,
  Sparkles,
} from "lucide-react";

import { CatalogExplorer } from "../../../components/catalog/CatalogExplorer";
import { JsonLd } from "../../../components/seo/JsonLd";
import { Breadcrumb } from "../../../components/ui/Breadcrumb";
import { getCatalogFilters, getCategories, searchProducts } from "../../../lib/api";
import {
  type SearchParamsRecord,
  catalogStateToSearchParams,
  parseCatalogQuery,
} from "../../../lib/catalog";
import { buildBreadcrumbSchema, buildSeoRobots } from "../../../lib/seo";
import { formatPersianNumber } from "../../../lib/utils";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  monitors: Monitor,
  storage: HardDrive,
  ram: Cpu,
  printers: Printer,
};

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParamsRecord>;
}

async function findCategory(slug: string) {
  const categories = await getCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await findCategory(slug);
  if (!category) {
    return { title: "دسته‌بندی یافت نشد" };
  }
  const seo = category.seo;
  const title = seo?.meta_title?.trim() || category.name;
  const description =
    seo?.meta_description?.trim() ||
    category.description ||
    `خرید ${category.name} با قیمت شفاف تومانی، تضمین اصالت کالا و گارانتی معتبر از فروشگاه رایا جور.`;
  const canonical = seo?.canonical_url?.trim() || `/category/${category.slug}`;
  const robots = buildSeoRobots(seo);

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    ...(robots ? { robots } : {}),
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: "رایا جور",
      url: canonical,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const category = await findCategory(slug);
  if (!category) notFound();

  const query = parseCatalogQuery(resolvedSearchParams, {
    lockedCategorySlug: category.slug,
  });
  const searchParamsForApi = catalogStateToSearchParams(query, {
    lockedCategorySlug: category.slug,
  });

  const [categories, filters, results] = await Promise.all([
    getCategories(),
    getCatalogFilters(category.slug),
    searchProducts(searchParamsForApi),
  ]);

  const Icon = CATEGORY_ICONS[category.slug] ?? Layers;

  return (
    <div className="relative">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "خانه", path: "/" },
          { name: "فروشگاه قطعات", path: "/products" },
          { name: category.name, path: `/category/${category.slug}` },
        ])}
      />
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <Breadcrumb
          items={[
            { label: "خانه", href: "/" },
            { label: "فروشگاه قطعات", href: "/products" },
            { label: category.name },
          ]}
        />

        {/* Category header banner */}
        <section className="relative mt-5 mb-7 overflow-hidden rounded-[26px] border border-blue-200/60 bg-[linear-gradient(135deg,#EFF6FF_0%,#ECFEFF_52%,#F8FAFC_100%)] p-6 shadow-[0_26px_70px_-50px_rgba(37,99,235,0.4)] sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid-soft opacity-35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-cyan-300/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 bottom-0 h-44 w-44 rounded-full bg-blue-300/20 blur-3xl"
          />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 sm:gap-5">
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-white text-blue-600 shadow-[0_16px_36px_-22px_rgba(37,99,235,0.55)] sm:h-16 sm:w-16">
                <Icon className="h-7 w-7 stroke-[1.7] sm:h-8 sm:w-8" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[24px] font-black tracking-tight text-slate-950 sm:text-[30px]">
                    {category.name}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/90 bg-white/80 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 shadow-sm backdrop-blur">
                    <span className="text-slate-900 tabular-nums">
                      {formatPersianNumber(category.product_count)}
                    </span>
                    محصول
                  </span>
                </div>
                <p className="mt-2.5 max-w-2xl text-[12.5px] leading-7 text-slate-600 sm:text-[13px]">
                  {category.description ||
                    `مشاهده و مقایسه ${category.name} با قیمت لحظه‌ای تومانی و مشخصات کامل فنی در فروشگاه رایا جور.`}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Link
                href={`/advisor?category=${encodeURIComponent(category.slug)}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-5 text-[12.5px] font-bold text-white shadow-[0_12px_26px_-14px_rgba(37,99,235,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
              >
                <Sparkles className="h-4 w-4" />
                مشاور هوشمند خرید {category.name}
              </Link>
              <Link
                href="/products"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white/85 px-4 text-[12px] font-bold text-slate-700 shadow-sm backdrop-blur transition-all duration-200 hover:border-blue-400/50 hover:text-blue-700"
              >
                همه قطعات
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        <CatalogExplorer
          initialResults={results}
          initialFilters={filters}
          initialQuery={query}
          categories={categories}
          lockedCategory={category}
        />
      </div>
    </div>
  );
}
