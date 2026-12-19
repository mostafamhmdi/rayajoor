import type { Metadata } from "next";

import { CatalogExplorer } from "../../components/catalog/CatalogExplorer";
import { JsonLd } from "../../components/seo/JsonLd";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { getCatalogFilters, getCategories, searchProducts } from "../../lib/api";
import {
  type SearchParamsRecord,
  catalogStateToSearchParams,
  parseCatalogQuery,
} from "../../lib/catalog";
import { buildBreadcrumbSchema } from "../../lib/seo";

export const metadata: Metadata = {
  title: "فروشگاه قطعات و تجهیزات دیجیتال",
  description:
    "خرید مانیتور، حافظه و SSD، رم و پرینتر با قیمت شفاف تومانی، تضمین اصالت کالا، گارانتی معتبر و ارسال سریع از فروشگاه تخصصی رایا جور.",
  alternates: {
    canonical: "/products",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "رایا جور",
    url: "/products",
    title: "فروشگاه قطعات و تجهیزات دیجیتال | رایا جور",
    description:
      "خرید مانیتور، حافظه و SSD، رم و پرینتر با قیمت شفاف تومانی، تضمین اصالت کالا، گارانتی معتبر و ارسال سریع از فروشگاه تخصصی رایا جور.",
  },
};

interface ProductsPageProps {
  searchParams: Promise<SearchParamsRecord>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedSearchParams = await searchParams;
  const query = parseCatalogQuery(resolvedSearchParams);
  const searchParamsForApi = catalogStateToSearchParams(query);

  const [categories, filters, results] = await Promise.all([
    getCategories(),
    getCatalogFilters(query.category || undefined),
    searchProducts(searchParamsForApi),
  ]);

  return (
    <div className="relative">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "خانه", path: "/" },
          { name: "فروشگاه قطعات", path: "/products" },
        ])}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] bg-[radial-gradient(65%_70%_at_80%_0%,rgba(37,99,235,0.09)_0%,rgba(6,182,212,0.05)_38%,rgba(248,250,252,0)_100%)]"
      />

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <Breadcrumb
          items={[
            { label: "خانه", href: "/" },
            { label: "فروشگاه قطعات" },
          ]}
        />

        <div className="mt-5 mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[24px] font-black tracking-tight text-slate-950 sm:text-[30px]">
              فروشگاه قطعات و تجهیزات دیجیتال
            </h1>
            <p className="mt-2.5 max-w-2xl text-[12.5px] leading-7 text-slate-500 sm:text-[13px]">
              مانیتور، حافظه، رم و پرینتر را با قیمت لحظه‌ای تومانی، مشخصات کامل و موجودی
              واقعی انبار مقایسه و انتخاب کنید؛ همه کالاها با اصالت و گارانتی معتبر.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/70 px-3 py-1.5 text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              تضمین اصالت کالا
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/70 bg-blue-50/70 px-3 py-1.5 text-blue-700">
              قیمت شفاف تومانی
            </span>
          </div>
        </div>

        <CatalogExplorer
          initialResults={results}
          initialFilters={filters}
          initialQuery={query}
          categories={categories}
        />
      </div>
    </div>
  );
}
