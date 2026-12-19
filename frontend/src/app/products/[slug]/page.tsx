import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, BookOpen, FileText, Layers } from "lucide-react";

import { ProductCard } from "../../../components/catalog/ProductCard";
import { ProductGallery } from "../../../components/product/ProductGallery";
import { ProductPurchasePanel } from "../../../components/product/ProductPurchasePanel";
import {
  ProductSectionNav,
  type ProductSectionNavItem,
} from "../../../components/product/ProductSectionNav";
import { Breadcrumb } from "../../../components/ui/Breadcrumb";
import { MarkdownContent } from "../../../components/ui/MarkdownContent";
import { JsonLd } from "../../../components/seo/JsonLd";
import { getProductDetail, searchProducts } from "../../../lib/api";
import {
  buildBreadcrumbSchema,
  buildProductSchema,
  buildSeoRobots,
  resolveAbsoluteAssetUrl,
} from "../../../lib/seo";
import type { SpecValue } from "../../../lib/types";
import {
  calcDiscountPercent,
  cn,
  formatPersianNumber,
  formatSpecValue,
  getBooleanSpecState,
} from "../../../lib/utils";

export const revalidate = 0;

const getProduct = cache(getProductDetail);

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return { title: "محصول یافت نشد" };
  }

  const seo = product.seo;
  const title = seo?.meta_title?.trim() || product.title;
  const description =
    seo?.meta_description?.trim() ||
    product.short_description ||
    `${product.title} با قیمت شفاف تومانی، تضمین اصالت کالا و گارانتی معتبر در فروشگاه رایا جور.`;
  const canonical = seo?.canonical_url?.trim() || `/products/${product.slug}`;
  const ogImage = resolveAbsoluteAssetUrl(
    seo?.og_image_url || product.primary_image_url || product.images?.[0]?.url,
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
      type: "website",
      locale: "fa_IR",
      siteName: "رایا جور",
      url: canonical,
      title,
      description,
      ...(ogImage
        ? { images: [{ url: ogImage, alt: product.title }] }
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

function renderSpecValue(attribute: SpecValue) {
  const specLike = {
    name: attribute.attribute_name,
    value: attribute.value,
    unit: attribute.unit,
    data_type: attribute.data_type,
  };
  const boolState = getBooleanSpecState(specLike);

  if (boolState === "positive") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        دارد
      </span>
    );
  }

  if (boolState === "negative") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-slate-100/80 px-2.5 py-1 text-[11px] font-bold text-slate-500">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        ندارد
      </span>
    );
  }

  return (
    <span className="text-[12.5px] font-bold text-slate-800 tabular-nums">
      {formatSpecValue(specLike)}
    </span>
  );
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    notFound();
  }

  const category = product.category;
  const categoryName = category?.name || product.category_name || "دسته‌بندی";
  const categorySlug = category?.slug || product.category_slug;
  const brandName = product.brand?.name || product.brand_name || null;

  const defaultVariant =
    product.variants?.find((variant) => variant.is_default) ?? product.variants?.[0] ?? null;
  const galleryPrice = defaultVariant?.price_toman ?? product.min_price_toman ?? 0;
  const galleryCompareAt = defaultVariant?.compare_at_price_toman ?? null;
  const galleryDiscount =
    typeof defaultVariant?.discount_percent === "number" && defaultVariant.discount_percent > 0
      ? Math.round(defaultVariant.discount_percent)
      : calcDiscountPercent(galleryPrice, galleryCompareAt);

  const specGroups = (product.spec_groups ?? []).filter(
    (group) => (group.attributes?.length ?? 0) > 0,
  );
  const keySpecs = product.key_specs ?? [];

  let relatedProducts = (product.related_products ?? [])
    .filter((item) => item.slug !== product.slug)
    .slice(0, 4);

  if (relatedProducts.length === 0 && categorySlug) {
    const fallbackResults = await searchProducts({
      category: categorySlug,
      page: 1,
      page_size: 6,
      sort: "featured",
    });
    relatedProducts = fallbackResults.items
      .filter((item) => item.slug !== product.slug)
      .slice(0, 4);
  }

  const descriptionSource =
    product.description_markdown?.trim() || product.short_description?.trim() || "";

  const sections: ProductSectionNavItem[] = [
    { id: "specs", label: "مشخصات فنی" },
    { id: "review", label: "نقد و بررسی" },
    { id: "related", label: "محصولات مشابه" },
  ];

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "خانه", path: "/" },
    { name: "فروشگاه", path: "/products" },
    ...(categorySlug
      ? [{ name: categoryName, path: `/category/${categorySlug}` }]
      : []),
    { name: product.title, path: `/products/${product.slug}` },
  ]);

  return (
    <main className="relative">
      <JsonLd data={buildProductSchema(product)} />
      <JsonLd data={breadcrumbSchema} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(65%_70%_at_82%_0%,rgba(37,99,235,0.08)_0%,rgba(6,182,212,0.05)_38%,rgba(248,250,252,0)_100%)]"
      />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Breadcrumb
          items={[
            { label: "خانه", href: "/" },
            { label: "فروشگاه", href: "/products" },
            ...(categorySlug
              ? [{ label: categoryName, href: `/category/${categorySlug}` }]
              : [{ label: categoryName }]),
            { label: product.title },
          ]}
        />

        {/* Above the fold: gallery + purchase panel */}
        <div className="mt-5 grid items-start gap-7 lg:grid-cols-12 lg:gap-8">
          <div className="min-w-0 lg:col-span-7">
            <ProductGallery
              title={product.title}
              brandName={brandName}
              images={product.images ?? []}
              fallbackImageUrl={product.primary_image_url}
              discountPercent={galleryDiscount}
            />
          </div>
          <div className="min-w-0 lg:col-span-5">
            <ProductPurchasePanel product={product} />
          </div>
        </div>

        {/* Below the fold */}
        <div className="mt-10 space-y-8 sm:mt-12 lg:mt-14">
          <ProductSectionNav sections={sections} />

          {/* Specifications */}
          <section id="specs" aria-labelledby="specs-heading" className="scroll-mt-40">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700">
                  <FileText className="h-3.5 w-3.5" />
                  داده‌های فنی دقیق
                </span>
                <h2
                  id="specs-heading"
                  className="mt-1.5 text-[20px] font-black tracking-tight text-slate-950 sm:text-[23px]"
                >
                  مشخصات فنی
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                تمام مقادیر بر اساس اعلام رسمی سازنده
              </span>
            </div>

            {specGroups.length > 0 ? (
              <div
                className={cn(
                  "grid gap-5 lg:items-start",
                  specGroups.length > 1 && "lg:grid-cols-2",
                )}
              >
                {specGroups.map((group) => (
                  <div
                    key={`${group.id}-${group.name}`}
                    className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_20px_50px_-42px_rgba(15,23,42,0.4)]"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3.5">
                      <h3 className="flex items-center gap-2 text-[13.5px] font-extrabold text-slate-900">
                        <span className="h-4 w-1 rounded-full bg-blue-600" />
                        {group.name}
                      </h3>
                      <span className="text-[10.5px] font-semibold text-slate-400 tabular-nums">
                        {formatPersianNumber(group.attributes.length)} ویژگی
                      </span>
                    </div>
                    <table className="w-full border-collapse text-right">
                      <tbody>
                        {group.attributes.map((attribute, index) => (
                          <tr
                            key={`${group.id}-${attribute.attribute_id}-${index}`}
                            className={cn(
                              "border-t border-slate-100 first:border-t-0",
                              index % 2 === 1 && "bg-slate-50/60",
                            )}
                          >
                            <th
                              scope="row"
                              className="w-[46%] px-5 py-3 align-top text-[12px] font-semibold leading-6 text-slate-500"
                            >
                              {attribute.attribute_name}
                            </th>
                            <td className="px-5 py-3 align-top leading-6">
                              {renderSpecValue(attribute)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ) : keySpecs.length > 0 ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_20px_50px_-42px_rgba(15,23,42,0.4)]">
                <table className="w-full border-collapse text-right">
                  <tbody>
                    {keySpecs.map((spec, index) => (
                      <tr
                        key={`${spec.name}-${index}`}
                        className={cn(
                          "border-t border-slate-100 first:border-t-0",
                          index % 2 === 1 && "bg-slate-50/60",
                        )}
                      >
                        <th
                          scope="row"
                          className="w-[46%] px-5 py-3 align-top text-[12px] font-semibold leading-6 text-slate-500"
                        >
                          {spec.name}
                        </th>
                        <td className="px-5 py-3 align-top leading-6">
                          {renderSpecValue({
                            attribute_id: index,
                            attribute_name: spec.name,
                            slug: "",
                            unit: spec.unit,
                            data_type: "string",
                            value: spec.value,
                            is_key_spec: true,
                            is_filterable: false,
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
                <Layers className="h-7 w-7 text-slate-300" />
                <p className="mt-3 text-[12.5px] font-semibold text-slate-500">
                  مشخصات فنی برای این محصول ثبت نشده است.
                </p>
              </div>
            )}
          </section>

          {/* Review / description */}
          <section id="review" aria-labelledby="review-heading" className="scroll-mt-40">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-cyan-700">
                  <BookOpen className="h-3.5 w-3.5" />
                  تجربه خرید آگاهانه
                </span>
                <h2
                  id="review-heading"
                  className="mt-1.5 text-[20px] font-black tracking-tight text-slate-950 sm:text-[23px]"
                >
                  نقد و بررسی
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {brandName ? `تحلیل تخصصی ${brandName}` : "تحلیل تخصصی رایا جور"}
              </span>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_20px_50px_-42px_rgba(15,23,42,0.4)] sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-cyan-100/40 blur-3xl"
              />
              <div className="relative max-w-4xl">
                {descriptionSource ? (
                  <MarkdownContent content={descriptionSource} />
                ) : (
                  <p className="text-[13px] leading-8 text-slate-500">
                    نقد و بررسی تخصصی برای این محصول هنوز منتشر نشده است؛ برای دریافت مشاوره
                    دقیق‌تر می‌توانید با کارشناسان رایا جور در ارتباط باشید.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Related products */}
          <section id="related" aria-labelledby="related-heading" className="scroll-mt-40">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700">
                  <Layers className="h-3.5 w-3.5" />
                  پیشنهادهای مرتبط
                </span>
                <h2
                  id="related-heading"
                  className="mt-1.5 text-[20px] font-black tracking-tight text-slate-950 sm:text-[23px]"
                >
                  محصولات مشابه
                </h2>
              </div>
              <Link
                href={categorySlug ? `/category/${categorySlug}` : "/products"}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-[11.5px] font-bold text-slate-700 transition-colors hover:border-blue-400/50 hover:text-blue-700"
              >
                مشاهده همه در {categoryName}
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>

            {relatedProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {relatedProducts.map((related) => (
                  <ProductCard key={related.id} product={related} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
                <Layers className="h-7 w-7 text-slate-300" />
                <p className="mt-3 text-[12.5px] font-semibold text-slate-500">
                  محصول مشابهی برای نمایش پیدا نشد.
                </p>
                <Link
                  href="/products"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-[12px] font-bold text-white transition-colors hover:bg-blue-500"
                >
                  مشاهده فروشگاه قطعات
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
