import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, BookOpen, Clock, Layers, Sparkles } from "lucide-react";

import type { BestOfSummary, BlogPostSummary } from "../../lib/types";
import {
  cn,
  formatPersianDate,
  formatPersianNumber,
  resolveMediaUrl,
} from "../../lib/utils";
import { Badge } from "../ui/Badge";
import { buttonVariants } from "../ui/Button";

export interface EditorialShowcaseProps {
  bestOf: BestOfSummary[];
  posts: BlogPostSummary[];
}

interface SectionHeadingProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  href: string;
  linkLabel: string;
}

function SectionHeading({ icon: Icon, title, subtitle, href, linkLabel }: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="flex items-center gap-2 text-[20px] font-black tracking-tight text-slate-950 sm:text-[23px]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-blue-100 bg-blue-50/80 text-blue-600">
            <Icon className="h-4 w-4" />
          </span>
          {title}
        </h2>
        <p className="mt-2 max-w-lg text-[12px] leading-7 text-slate-500">{subtitle}</p>
      </div>
      <Link
        href={href}
        className="inline-flex w-fit shrink-0 items-center gap-1.5 text-[11.5px] font-bold text-blue-700 transition-colors hover:text-blue-800"
      >
        {linkLabel}
        <ArrowLeft className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

interface EditorialEmptyProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}

function EditorialEmpty({ icon: Icon, title, description, href, linkLabel }: EditorialEmptyProps) {
  return (
    <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-[13px] font-bold text-slate-800">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] leading-6 text-slate-500">
        {description}
      </p>
      <Link
        href={href}
        className={buttonVariants({
          variant: "secondary",
          size: "sm",
          className: "mt-4 rounded-xl",
        })}
      >
        {linkLabel}
        <ArrowLeft className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export function EditorialShowcase({ bestOf, posts }: EditorialShowcaseProps) {
  const visibleBestOf = bestOf.slice(0, 3);
  const visiblePosts = posts.slice(0, 3);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="راهنماها و مجله رایا جور">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-7">
        {/* Best-Of guides */}
        <div className="lg:col-span-7">
          <SectionHeading
            icon={Sparkles}
            title="بهترین‌ها بر اساس نیاز شما"
            subtitle="راهنماهای مقایسه‌ای با قیمت لحظه‌ای تومان، مزایا و معایب شفاف و معیارهای انتخاب کارشناسی."
            href="/best"
            linkLabel="همه راهنماهای بهترین‌ها"
          />

          {visibleBestOf.length > 0 ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {visibleBestOf.map((item, index) => {
                const isLead = index === 0;
                const coverSrc = resolveMediaUrl(item.cover_image_url);
                return (
                  <Link
                    key={item.id}
                    href={`/best/${item.slug}`}
                    className={cn(
                      "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-[0_18px_40px_-15px_rgba(37,99,235,0.18)]",
                      isLead && "sm:col-span-2",
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-full flex-1",
                        isLead ? "flex-col sm:flex-row sm:items-stretch" : "flex-col",
                      )}
                    >
                      <div
                        className={cn(
                          "relative shrink-0 overflow-hidden border-b border-slate-200/70 bg-[linear-gradient(135deg,#EFF6FF_0%,#ECFEFF_60%,#F8FAFC_100%)]",
                          isLead
                            ? "aspect-[16/10] sm:aspect-auto sm:w-48 sm:border-b-0 sm:border-l lg:w-56"
                            : "aspect-[16/9]",
                        )}
                      >
                        <span className="pointer-events-none absolute inset-0 bg-dot-grid-soft opacity-30" />
                        {coverSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={coverSrc}
                            alt={item.title}
                            loading="lazy"
                            className="relative h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                          />
                        ) : (
                          <span className="relative flex h-full w-full flex-col items-center justify-center gap-2 text-blue-500/80">
                            <Sparkles className="h-7 w-7 stroke-[1.5]" />
                            {item.category_name ? (
                              <span className="text-[11px] font-bold text-slate-500">
                                {item.category_name}
                              </span>
                            ) : null}
                          </span>
                        )}
                      </div>

                      <div
                        className={cn(
                          "flex flex-1 flex-col p-4",
                          isLead && "sm:p-5",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {item.category_name ? (
                            <Badge variant="cobalt" className="px-2.5 py-1 text-[10px]">
                              {item.category_name}
                            </Badge>
                          ) : null}
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                            <span className="text-slate-900 tabular-nums">
                              {formatPersianNumber(item.item_count)}
                            </span>
                            انتخاب برتر
                          </span>
                        </div>

                        <h3
                          className={cn(
                            "mt-2.5 line-clamp-2 font-extrabold text-slate-950 transition-colors duration-200 group-hover:text-blue-700",
                            isLead
                              ? "text-[16px] leading-8 sm:text-[18px]"
                              : "text-[14px] leading-7",
                          )}
                        >
                          {item.title}
                        </h3>

                        {item.hero_subtitle ? (
                          <p className="mt-2 line-clamp-2 text-[11.5px] leading-6 text-slate-500">
                            {item.hero_subtitle}
                          </p>
                        ) : null}

                        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[11.5px] font-bold text-blue-700">
                          مطالعه راهنمای کامل
                          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EditorialEmpty
              icon={Sparkles}
              title="هنوز راهنمای بهترین‌ها منتشر نشده است"
              description="به‌زودی مقایسه‌های تخصصی مانیتور، حافظه، رم و پرینتر را با قیمت لحظه‌ای تومان اینجا خواهید دید."
              href="/best"
              linkLabel="مشاهده صفحه بهترین‌ها"
            />
          )}
        </div>

        {/* Latest magazine posts */}
        <div className="lg:col-span-5">
          <SectionHeading
            icon={BookOpen}
            title="تازه‌های مجله سخت‌افزار رایا جور"
            subtitle="راهنماهای کاربردی و نکات خرید تجهیزات دیجیتال، به زبان ساده و دقیق."
            href="/blog"
            linkLabel="همه مقالات مجله"
          />

          {visiblePosts.length > 0 ? (
            <div className="mt-5 space-y-3.5">
              {visiblePosts.map((post) => {
                const coverSrc = resolveMediaUrl(post.cover_image_url);
                const dateLabel = formatPersianDate(post.published_at);
                return (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="group flex items-stretch gap-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-[0_16px_36px_-20px_rgba(37,99,235,0.22)]"
                  >
                    <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200/70 bg-[linear-gradient(135deg,#EFF6FF_0%,#ECFEFF_60%,#F8FAFC_100%)] sm:h-28 sm:w-32">
                      <span className="pointer-events-none absolute inset-0 bg-dot-grid-soft opacity-25" />
                      {coverSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coverSrc}
                          alt={post.title}
                          loading="lazy"
                          className="relative h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                      ) : (
                        <span className="relative flex h-full w-full items-center justify-center text-blue-500/75">
                          <BookOpen className="h-6 w-6 stroke-[1.5]" />
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col py-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10.5px] font-bold text-blue-700">
                          {post.category.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500">
                          <Clock className="h-3 w-3" />
                          {formatPersianNumber(post.reading_time_minutes)} دقیقه مطالعه
                        </span>
                      </div>

                      <h3 className="mt-1.5 line-clamp-2 text-[13px] font-extrabold leading-6 text-slate-900 transition-colors duration-200 group-hover:text-blue-700">
                        {post.title}
                      </h3>

                      <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-[10px] text-slate-400">
                        <span className="truncate">
                          {dateLabel || post.author_name || "مجله رایا جور"}
                        </span>
                        <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-blue-600 transition-transform duration-200 group-hover:-translate-x-0.5" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EditorialEmpty
              icon={Layers}
              title="هنوز مقاله‌ای در مجله منتشر نشده است"
              description="به‌زودی راهنماهای خرید و مقالات تخصصی سخت‌افزار در مجله رایا جور منتشر می‌شوند."
              href="/blog"
              linkLabel="مشاهده مجله سخت‌افزار"
            />
          )}
        </div>
      </div>
    </section>
  );
}
