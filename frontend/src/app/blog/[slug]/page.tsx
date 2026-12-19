import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  Clock,
  Layers,
  Newspaper,
  RefreshCw,
  Sparkles,
  Tag,
  User,
} from "lucide-react";

import { ProductCard } from "../../../components/catalog/ProductCard";
import { FaqAccordion } from "../../../components/editorial/FaqAccordion";
import { JsonLd } from "../../../components/seo/JsonLd";
import {
  MarkdownContent,
  extractMarkdownHeadings,
} from "../../../components/ui/MarkdownContent";
import { getBlogPostDetail } from "../../../lib/api";
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildSeoRobots,
  resolveAbsoluteAssetUrl,
} from "../../../lib/seo";
import {
  cn,
  formatPersianDate,
  formatPersianNumber,
  resolveMediaUrl,
} from "../../../lib/utils";

interface BlogDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BlogDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostDetail(slug);
  if (!post) {
    return { title: "مقاله پیدا نشد" };
  }

  const seo = post.seo;
  const title = seo?.meta_title?.trim() || post.title;
  const description = seo?.meta_description?.trim() || post.excerpt;
  const canonical = seo?.canonical_url?.trim() || `/blog/${post.slug}`;
  const ogImage = resolveAbsoluteAssetUrl(
    seo?.og_image_url || post.cover_image_url,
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
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at ?? undefined,
      authors: post.author_name ? [post.author_name] : undefined,
      ...(ogImage
        ? { images: [{ url: ogImage, width: 1200, height: 630, alt: post.title }] }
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

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  const post = await getBlogPostDetail(slug);

  if (!post) notFound();

  const coverSrc = resolveMediaUrl(post.cover_image_url);
  const headings = extractMarkdownHeadings(post.body_markdown);
  const hasFaq = (post.faq ?? []).length > 0;
  const faqSchema = buildFaqSchema(post.faq);
  const relatedProducts = post.related_products ?? [];
  const publishedLabel = formatPersianDate(post.published_at);
  const updatedLabel = formatPersianDate(post.updated_at);
  const categorySlug = post.category?.slug;
  const categoryHref = categorySlug
    ? `/blog?category=${encodeURIComponent(categorySlug)}`
    : "/blog";
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "خانه", path: "/" },
    { name: "مجله سخت‌افزار", path: "/blog" },
    { name: post.title, path: `/blog/${post.slug}` },
  ]);

  return (
    <div
      dir="rtl"
      className="mx-auto max-w-7xl px-4 py-6 pb-16 sm:px-6 sm:py-8 sm:pb-20 lg:px-8"
    >
      <JsonLd data={buildArticleSchema(post)} />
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
        <Link href="/blog" className="transition-colors hover:text-blue-700">
          مجله سخت‌افزار
        </Link>
        <ChevronLeft className="h-3 w-3 text-slate-300" />
        <span className="line-clamp-1 max-w-[60vw] text-slate-800 sm:max-w-md">
          {post.title}
        </span>
      </nav>

      <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Article column */}
        <article className="min-w-0 overflow-hidden rounded-[30px] border border-slate-200/80 bg-white shadow-[0_30px_74px_-54px_rgba(15,23,42,0.5)] lg:col-span-8 xl:col-span-9">
          <header className="p-5 pb-0 sm:p-8 sm:pb-0">
            <div className="flex flex-wrap items-center gap-2">
              {post.category?.name ? (
                <Link
                  href={categoryHref}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-3 py-1.5 text-[10.5px] font-extrabold text-white shadow-[0_10px_22px_-12px_rgba(249,115,22,0.95)] transition-all hover:brightness-105"
                >
                  <Tag className="h-3 w-3" />
                  {post.category.name}
                </Link>
              ) : null}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-2.5 py-1.5 text-[10.5px] font-bold text-blue-700 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {formatPersianNumber(post.reading_time_minutes)} دقیقه مطالعه
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                به‌روزرسانی زنده فروشگاه
              </span>
            </div>

            <h1 className="mt-4 text-[1.65rem] font-black leading-[1.6] tracking-tight text-slate-950 sm:text-[2.05rem]">
              {post.title}
            </h1>

            {post.excerpt ? (
              <p className="mt-3 border-r-2 border-blue-500/60 pr-3.5 text-[12.5px] leading-8 text-slate-500 sm:text-[13px]">
                {post.excerpt}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-slate-100 py-4 text-[10.5px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-blue-200/80 bg-blue-50 text-blue-700">
                  <User className="h-3.5 w-3.5" />
                </span>
                {post.author_name || "تحریریه رایا جور"}
              </span>
              {publishedLabel ? (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                  انتشار: {publishedLabel}
                </span>
              ) : null}
              {updatedLabel ? (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                  آخرین به‌روزرسانی: {updatedLabel}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                {formatPersianNumber(post.reading_time_minutes)} دقیقه مطالعه
              </span>
            </div>

            {/* Cover */}
            <div className="relative mt-5 overflow-hidden rounded-[24px] border border-slate-200/70 bg-[linear-gradient(135deg,#0F172A_0%,#111C36_55%,#1E3A8A_120%)]">
              {coverSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={coverSrc}
                  alt={post.title}
                  className="aspect-[16/9] w-full object-cover"
                />
              ) : (
                <span className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 text-slate-300">
                  <Newspaper className="h-12 w-12 stroke-[1.4] text-cyan-300" />
                  <span className="text-[12px] font-bold">
                    مجله سخت‌افزار رایا جور
                  </span>
                </span>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent"
              />
            </div>
          </header>

          {/* Body */}
          <div className="px-5 pb-7 pt-5 sm:px-8 sm:pb-9 sm:pt-6">
            <MarkdownContent content={post.body_markdown} />
          </div>

          {/* FAQ */}
          {hasFaq ? (
            <div className="border-t border-slate-100 bg-slate-50/40 px-5 py-7 sm:px-8 sm:py-8">
              <FaqAccordion
                items={post.faq}
                title="پرسش‌های متداول این مقاله"
                subtitle="پاسخ کوتاه به سوال‌هایی که ممکن است پس از مطالعه داشته باشید"
              />
            </div>
          ) : null}
        </article>

        {/* Sticky sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="flex flex-col gap-4 lg:sticky lg:top-24">
            {headings.length > 0 ? (
              <nav
                aria-label="فهرست مطالب"
                className="rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-[0_22px_52px_-46px_rgba(15,23,42,0.45)]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h2 className="flex items-center gap-1.5 text-[12.5px] font-black text-slate-950">
                    <BookOpen className="h-4 w-4 text-blue-600" />
                    فهرست مطالب
                  </h2>
                  <span className="rounded-full border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[9.5px] font-bold text-slate-500 tabular-nums">
                    {formatPersianNumber(headings.length)} بخش
                  </span>
                </div>
                <ol className="mt-3 space-y-0.5 border-r-2 border-slate-100 pr-3">
                  {headings.map((heading, index) => (
                    <li key={`${heading.id}-${index}`}>
                      <a
                        href={`#${heading.id}`}
                        className={cn(
                          "block rounded-lg py-1.5 leading-6 transition-colors hover:text-blue-700",
                          heading.level === 3
                            ? "pr-3 text-[11px] font-medium text-slate-500"
                            : "text-[11.5px] font-extrabold text-slate-700",
                        )}
                      >
                        {heading.plainText}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}

            {/* Store advisor promo */}
            <div className="relative overflow-hidden rounded-[24px] border border-slate-700/70 bg-[linear-gradient(135deg,#0B1220_0%,#111C36_55%,#1E3A8A_130%)] p-5 text-white shadow-[0_26px_60px_-42px_rgba(15,23,42,0.85)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-10 -top-12 h-32 w-32 rounded-full bg-[#06B6D4]/25 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-14 -right-10 h-36 w-36 rounded-full bg-[#2563EB]/35 blur-2xl"
              />
              <div className="relative">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.07] text-orange-300">
                  <Sparkles className="h-5 w-5" />
                </span>
                <h2 className="mt-3 text-[14px] font-black leading-7 text-white">
                  مطمئن نیستید کدام قطعه مناسب شماست؟
                </h2>
                <p className="mt-1.5 text-[11px] leading-7 text-slate-300">
                  مشاور هوشمند خرید رایا جور در ۳۰ ثانیه بر اساس کاربری و بودجه
                  تومانی شما، بهترین گزینه‌های موجود فروشگاه را پیشنهاد می‌دهد.
                </p>
                <Link
                  href="/advisor"
                  className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-4 text-[11.5px] font-extrabold text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.95)] transition-all duration-200 hover:brightness-110"
                >
                  رفتن به مشاور خرید
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="hidden rounded-[22px] border border-slate-200/80 bg-white p-4 shadow-[0_20px_46px_-44px_rgba(15,23,42,0.45)] lg:block">
              <p className="text-[10.5px] font-bold leading-6 text-slate-500">
                قیمت‌ها و موجودی محصولات معرفی‌شده در این مقاله به‌صورت زنده از
                فروشگاه رایا جور خوانده می‌شود.
              </p>
              <Link
                href="/best"
                className="mt-2 inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-blue-700 transition-colors hover:text-blue-800"
              >
                مشاهده رتبه‌بندی بهترین انتخاب‌ها
                <ArrowLeft className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Related products */}
      {relatedProducts.length > 0 ? (
        <section className="mt-10" aria-label="محصولات مرتبط با مقاله">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-2.5 py-1 text-[10px] font-extrabold text-blue-700">
                <Layers className="h-3.5 w-3.5" />
                پیشنهاد خریداران
              </span>
              <h2 className="mt-2.5 text-[19px] font-black leading-9 tracking-tight text-slate-950 sm:text-[21px]">
                محصولات مرتبط با این مقاله
              </h2>
              <p className="mt-1.5 text-[11.5px] leading-7 text-slate-500">
                قیمت لحظه‌ای تومانی، موجودی و مشخصات کلیدی؛ همه مستقیماً از فروشگاه
                رایا جور
              </p>
            </div>
            <Link
              href="/blog"
              className="inline-flex h-10 w-fit items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[11px] font-extrabold text-slate-600 transition-colors hover:border-blue-300/80 hover:bg-blue-50/50 hover:text-blue-700"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              بازگشت به مجله
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
