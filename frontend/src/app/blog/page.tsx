import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Newspaper,
  Sparkles,
  User,
} from "lucide-react";

import { JsonLd } from "../../components/seo/JsonLd";
import { getBlogCategories, getBlogPosts } from "../../lib/api";
import { buildBreadcrumbSchema } from "../../lib/seo";
import type { BlogPostSummary } from "../../lib/types";
import {
  cn,
  formatPersianDate,
  formatPersianNumber,
  resolveMediaUrl,
  toEnglishDigits,
} from "../../lib/utils";

export const metadata: Metadata = {
  title: "مجله سخت‌افزار و راهنمای خرید",
  description:
    "مقالات آموزشی، راهنمای خرید و تحلیل‌های تخصصی مانیتور، حافظه، رم و پرینتر در مجله سخت‌افزار رایا جور.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "رایا جور",
    url: "/blog",
    title: "مجله سخت‌افزار و راهنمای خرید | رایا جور",
    description:
      "مقالات آموزشی، راهنمای خرید و تحلیل‌های تخصصی مانیتور، حافظه، رم و پرینتر در مجله سخت‌افزار رایا جور.",
  },
};

interface BlogIndexPageProps {
  searchParams: Promise<{
    category?: string | string[];
    page?: string | string[];
  }>;
}

const PAGE_SIZE = 9;

function buildBlogHref(categorySlug?: string, page = 1): string {
  const params = new URLSearchParams();
  if (categorySlug) params.set("category", categorySlug);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/blog?${query}` : "/blog";
}

function parsePageParam(raw?: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return 1;
  const parsed = Number.parseInt(toEnglishDigits(value).replace(/[^\d]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function ReadingTimeBadge({ minutes }: { minutes: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/65 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md tabular-nums">
      <Clock className="h-3 w-3 text-cyan-300" />
      {formatPersianNumber(minutes)} دقیقه مطالعه
    </span>
  );
}

function BlogPostCard({ post }: { post: BlogPostSummary }) {
  const coverSrc = resolveMediaUrl(post.cover_image_url);
  const href = `/blog/${post.slug}`;
  const publishedLabel = formatPersianDate(post.published_at);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_24px_60px_-48px_rgba(15,23,42,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-400/50 hover:shadow-[0_28px_64px_-30px_rgba(37,99,235,0.26)]">
      <Link
        href={href}
        aria-label={post.title}
        className="relative block aspect-[16/10] overflow-hidden border-b border-slate-200/70 bg-[linear-gradient(135deg,#0F172A_0%,#111C36_55%,#1E3A8A_120%)]"
      >
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={post.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
          />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-300">
            <BookOpen className="h-9 w-9 stroke-[1.4] text-cyan-300" />
            <span className="text-[11px] font-bold">مجله سخت‌افزار رایا جور</span>
          </span>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent"
        />

        {post.category?.name ? (
          <span className="absolute right-3 top-3 inline-flex max-w-[62%] items-center gap-1 rounded-full bg-[#F97316] px-2.5 py-1 text-[10px] font-extrabold text-white shadow-[0_10px_20px_-10px_rgba(249,115,22,0.9)]">
            <span className="truncate">{post.category.name}</span>
          </span>
        ) : null}

        <span className="absolute left-3 top-3">
          <ReadingTimeBadge minutes={post.reading_time_minutes} />
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-400">
          {publishedLabel ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CalendarDays className="h-3 w-3" />
              {publishedLabel}
            </span>
          ) : null}
          {post.author_name ? (
            <>
              <span className="text-slate-300">•</span>
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3" />
                {post.author_name}
              </span>
            </>
          ) : null}
        </div>

        <h3 className="mt-2.5 text-[15.5px] font-black leading-8 tracking-tight text-slate-950 transition-colors group-hover:text-blue-700">
          <Link href={href} className="line-clamp-2">
            {post.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-3 text-[11.5px] leading-7 text-slate-500">
          {post.excerpt}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <Link
            href={href}
            className="text-[11.5px] font-extrabold text-blue-700 transition-colors hover:text-blue-800"
          >
            خواندن مقاله کامل
          </Link>
          <Link
            href={href}
            aria-label={`خواندن ${post.title}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-slate-500 transition-all duration-200 group-hover:border-blue-300/80 group-hover:bg-blue-600 group-hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function FeaturedPostCard({ post }: { post: BlogPostSummary }) {
  const coverSrc = resolveMediaUrl(post.cover_image_url);
  const href = `/blog/${post.slug}`;
  const publishedLabel = formatPersianDate(post.published_at);

  return (
    <article className="group relative grid overflow-hidden rounded-[30px] border border-slate-200/80 bg-[linear-gradient(135deg,#0B1220_0%,#111C36_52%,#1E3A8A_125%)] text-white shadow-[0_36px_86px_-54px_rgba(15,23,42,0.85)] lg:grid-cols-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-dot-grid opacity-[0.14] [background-size:22px_22px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#2563EB]/30 blur-3xl"
      />

      <Link
        href={href}
        aria-label={post.title}
        className="relative block min-h-[230px] overflow-hidden bg-[#0F172A] sm:min-h-[300px] lg:col-span-7 lg:min-h-[400px]"
      >
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={post.title}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#0F172A_0%,#111C36_55%,#1E3A8A_120%)] text-slate-300">
            <Newspaper className="h-12 w-12 stroke-[1.4] text-cyan-300" />
            <span className="text-[12px] font-bold">مجله سخت‌افزار رایا جور</span>
          </span>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent lg:bg-gradient-to-l lg:from-[#0B1220]/80 lg:via-transparent lg:to-transparent"
        />

        <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-3 py-1.5 text-[10.5px] font-extrabold text-white shadow-[0_12px_24px_-12px_rgba(249,115,22,0.95)]">
          <Sparkles className="h-3.5 w-3.5" />
          مقاله ویژه تحریریه
        </span>

        <span className="absolute bottom-4 left-4">
          <ReadingTimeBadge minutes={post.reading_time_minutes} />
        </span>
      </Link>

      <div className="relative flex flex-col justify-center gap-3 p-6 sm:p-8 lg:col-span-5">
        <div className="flex flex-wrap items-center gap-2">
          {post.category?.name ? (
            <Link
              href={
                post.category.slug
                  ? buildBlogHref(post.category.slug)
                  : "/blog"
              }
              className="inline-flex items-center rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2.5 py-1 text-[10px] font-extrabold text-cyan-200 backdrop-blur transition-colors hover:border-cyan-200/50 hover:text-white"
            >
              {post.category.name}
            </Link>
          ) : null}
          {publishedLabel ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 tabular-nums">
              <CalendarDays className="h-3 w-3" />
              {publishedLabel}
            </span>
          ) : null}
        </div>

        <h2 className="text-[20px] font-black leading-[1.7] tracking-tight text-white sm:text-[25px]">
          <Link href={href} className="transition-colors hover:text-cyan-200">
            {post.title}
          </Link>
        </h2>

        <p className="line-clamp-3 text-[12px] leading-8 text-slate-300 sm:text-[12.5px]">
          {post.excerpt}
        </p>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-slate-300">
            <User className="h-3.5 w-3.5 text-blue-200" />
            {post.author_name || "تحریریه رایا جور"}
          </span>
          <Link
            href={href}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-4 text-[11.5px] font-extrabold text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.95)] transition-all duration-200 hover:brightness-110"
          >
            خواندن مقاله کامل
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default async function BlogIndexPage({ searchParams }: BlogIndexPageProps) {
  const resolved = await searchParams;
  const rawCategory = Array.isArray(resolved.category)
    ? resolved.category[0]
    : resolved.category;
  const selectedCategory = rawCategory?.trim() || undefined;
  const currentPage = parsePageParam(resolved.page);

  const [categories, posts] = await Promise.all([
    getBlogCategories(),
    getBlogPosts({
      category: selectedCategory,
      page: currentPage,
      page_size: PAGE_SIZE,
    }),
  ]);

  const activeCategory = selectedCategory
    ? categories.find((category) => category.slug === selectedCategory)
    : undefined;
  const activeCategoryName = selectedCategory
    ? activeCategory?.name ?? "دسته‌بندی انتخابی"
    : null;

  const totalPosts = posts.total ?? 0;
  const totalPages = Math.max(1, posts.total_pages ?? 1);
  const featured = currentPage === 1 ? posts.items[0] : undefined;
  const gridPosts = featured ? posts.items.slice(1) : posts.items;
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div dir="rtl" className="mx-auto max-w-7xl px-4 py-7 pb-16 sm:px-6 sm:py-9 sm:pb-20 lg:px-8">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "خانه", path: "/" },
          { name: "مجله سخت‌افزار", path: "/blog" },
        ])}
      />
      {/* Magazine header */}
      <header className="relative overflow-hidden rounded-[30px] border border-slate-200/80 bg-white p-6 shadow-[0_30px_70px_-52px_rgba(15,23,42,0.45)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-blue-100/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-cyan-100/60 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <nav
              aria-label="مسیر صفحه"
              className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-400"
            >
              <Link href="/" className="transition-colors hover:text-blue-700">
                خانه
              </Link>
              <ChevronLeft className="h-3 w-3 text-slate-300" />
              <span className="text-slate-600">مجله سخت‌افزار</span>
            </nav>

            <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-orange-50 px-3 py-1.5 text-[10.5px] font-extrabold text-orange-700">
              <Newspaper className="h-3.5 w-3.5" />
              مجله سخت‌افزار رایا جور
            </span>

            <h1 className="mt-4 text-[1.75rem] font-black leading-[1.5] tracking-tight text-slate-950 sm:text-[2.25rem]">
              راهنمای خرید و تحلیل{" "}
              <span className="bg-[linear-gradient(90deg,#2563EB_0%,#0891B2_100%)] bg-clip-text text-transparent">
                سخت‌افزار
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-[12.5px] leading-8 text-slate-500 sm:text-[13px]">
              مقالات آموزشی، راهنمای انتخاب هوشمندانه و تحلیل‌های تخصصی دنیای
              سخت‌افزار؛ از مانیتور و حافظه تا رم و پرینتر، همراه با قیمت و موجودی
              زنده فروشگاه.
            </p>
          </div>

          <div className="hidden shrink-0 flex-col items-center justify-center gap-2 rounded-[26px] border border-blue-200/70 bg-[linear-gradient(135deg,#EFF6FF_0%,#ECFEFF_100%)] px-6 py-5 text-center shadow-inner sm:flex">
            <BookOpen className="h-8 w-8 text-blue-600 stroke-[1.5]" />
            <span className="text-[19px] font-black text-slate-950 tabular-nums">
              {formatPersianNumber(totalPosts)}
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              مقاله منتشرشده
            </span>
          </div>
        </div>
      </header>

      {/* Category filter pills */}
      <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_20px_48px_-40px_rgba(15,23,42,0.45)] sm:p-3">
        <Link
          href={buildBlogHref()}
          className={cn(
            "inline-flex h-10 items-center justify-center rounded-xl px-4 text-[11.5px] font-extrabold transition-all duration-200",
            !selectedCategory
              ? "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_24px_-14px_rgba(37,99,235,0.9)]"
              : "border border-transparent bg-slate-50 text-slate-600 hover:border-blue-200/80 hover:bg-blue-50/60 hover:text-blue-700",
          )}
        >
          همه مقالات
        </Link>
        {categories.map((category) => {
          const active = selectedCategory === category.slug;
          return (
            <Link
              key={category.slug}
              href={buildBlogHref(category.slug)}
              className={cn(
                "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[11.5px] font-extrabold transition-all duration-200",
                active
                  ? "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_24px_-14px_rgba(37,99,235,0.9)]"
                  : "border border-transparent bg-slate-50 text-slate-600 hover:border-blue-200/80 hover:bg-blue-50/60 hover:text-blue-700",
              )}
            >
              {category.name}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[9.5px] font-black tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-white text-slate-500",
                )}
              >
                {formatPersianNumber(category.post_count)}
              </span>
            </Link>
          );
        })}
      </div>

      {activeCategory?.description ? (
        <p className="mt-3 px-1 text-[11px] leading-7 text-slate-500">
          {activeCategory.description}
        </p>
      ) : null}

      {/* Empty state */}
      {posts.items.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-[28px] border border-dashed border-slate-300/80 bg-white px-5 py-16 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-400">
            <Layers className="h-6 w-6" />
          </span>
          <h2 className="text-[15px] font-black text-slate-900">
            {currentPage > 1
              ? "مقاله‌ای در این صفحه وجود ندارد"
              : selectedCategory
                ? "برای این دسته‌بندی هنوز مقاله‌ای منتشر نشده است"
                : "هنوز مقاله‌ای منتشر نشده است"}
          </h2>
          <p className="max-w-md text-[12px] leading-7 text-slate-500">
            به‌زودی مطالب تازه‌ای در مجله سخت‌افزار رایا جور منتشر می‌شود. در این
            فاصله می‌توانید از مشاور هوشمند خرید یا رتبه‌بندی‌های تحریریه استفاده کنید.
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
            {selectedCategory || currentPage > 1 ? (
              <Link
                href="/blog"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-4 text-[12px] font-extrabold text-white transition-colors hover:bg-blue-500"
              >
                مشاهده همه مقالات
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
        <>
          {/* Featured article */}
          {featured ? (
            <section className="mt-6" aria-label="مقاله ویژه">
              <FeaturedPostCard post={featured} />
            </section>
          ) : null}

          {/* Magazine grid */}
          {gridPosts.length > 0 ? (
            <section className="mt-8" aria-label="فهرست مقالات">
              <div className="mb-4 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-2.5 py-1 text-[10px] font-extrabold text-blue-700">
                    <BookOpen className="h-3.5 w-3.5" />
                    {featured ? "تازه‌ترین مطالب مجله" : "مقالات مجله"}
                  </span>
                  <h2 className="mt-2.5 text-[18px] font-black leading-9 tracking-tight text-slate-950 sm:text-[20px]">
                    {activeCategoryName
                      ? `مقالات ${activeCategoryName}`
                      : "تازه‌ترین مقالات سخت‌افزاری"}
                  </h2>
                  <p className="mt-1 text-[11.5px] leading-7 text-slate-500">
                    راهنماهای کاربردی و تحلیل‌های فنی برای انتخابی مطمئن‌تر
                  </p>
                </div>
                <span className="inline-flex w-fit items-center rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-500 tabular-nums">
                  {formatPersianNumber(totalPosts)} مقاله
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {gridPosts.map((post) => (
                  <BlogPostCard key={post.slug} post={post} />
                ))}
              </div>
            </section>
          ) : null}

          {/* Pagination */}
          {totalPages > 1 ? (
            <nav
              aria-label="صفحه‌بندی مقالات"
              className="mt-9 flex flex-wrap items-center justify-center gap-2"
            >
              {currentPage > 1 ? (
                <Link
                  href={buildBlogHref(selectedCategory, currentPage - 1)}
                  rel="prev"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[11.5px] font-extrabold text-slate-600 transition-colors hover:border-blue-300/80 hover:bg-blue-50/50 hover:text-blue-700"
                >
                  <ChevronRight className="h-4 w-4" />
                  صفحه قبل
                </Link>
              ) : (
                <span className="inline-flex h-10 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50 px-3.5 text-[11.5px] font-extrabold text-slate-300">
                  <ChevronRight className="h-4 w-4" />
                  صفحه قبل
                </span>
              )}

              <div className="flex items-center gap-1.5">
                {pageNumbers.map((pageNumber) => {
                  const active = pageNumber === currentPage;
                  return (
                    <Link
                      key={pageNumber}
                      href={buildBlogHref(selectedCategory, pageNumber)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex h-10 w-10 items-center justify-center rounded-xl text-[11.5px] font-extrabold transition-all duration-200 tabular-nums",
                        active
                          ? "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_12px_24px_-14px_rgba(37,99,235,0.9)]"
                          : "border border-slate-200/90 bg-white text-slate-600 hover:border-blue-300/80 hover:bg-blue-50/50 hover:text-blue-700",
                      )}
                    >
                      {formatPersianNumber(pageNumber)}
                    </Link>
                  );
                })}
              </div>

              {currentPage < totalPages ? (
                <Link
                  href={buildBlogHref(selectedCategory, currentPage + 1)}
                  rel="next"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[11.5px] font-extrabold text-slate-600 transition-colors hover:border-blue-300/80 hover:bg-blue-50/50 hover:text-blue-700"
                >
                  صفحه بعد
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              ) : (
                <span className="inline-flex h-10 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50 px-3.5 text-[11.5px] font-extrabold text-slate-300">
                  صفحه بعد
                  <ChevronLeft className="h-4 w-4" />
                </span>
              )}
            </nav>
          ) : null}
        </>
      )}

      {/* Store promo */}
      <section className="mt-10 overflow-hidden rounded-[28px] border border-slate-200/80 bg-[linear-gradient(135deg,#0B1220_0%,#111C36_55%,#1E3A8A_125%)] p-6 text-white shadow-[0_28px_66px_-50px_rgba(15,23,42,0.85)] sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-400/10 px-2.5 py-1 text-[10px] font-extrabold text-orange-200">
              <Sparkles className="h-3.5 w-3.5 text-orange-300" />
              انتخاب سریع‌تر با مشاور هوشمند
            </span>
            <h2 className="mt-2.5 text-[17px] font-black leading-8 text-white sm:text-[19px]">
              بین چند گزینه مانده‌اید؟ در ۳۰ ثانیه به انتخاب برسید
            </h2>
            <p className="mt-1.5 text-[11.5px] leading-7 text-slate-300">
              نوع قطعه، کاربری اصلی و بودجه تومانی خود را بگویید تا مشاور رایا جور
              بهترین محصولات موجود را با درصد تطابق پیشنهاد دهد.
            </p>
          </div>
          <Link
            href="/advisor"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-5 text-[12.5px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(37,99,235,0.95)] transition-all hover:brightness-110"
          >
            شروع مشاور هوشمند
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
