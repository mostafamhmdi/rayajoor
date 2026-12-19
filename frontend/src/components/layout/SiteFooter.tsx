import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { BRAND_CONFIG } from "../../config/brand";
import type { Category } from "../../lib/types";
import { formatPersianNumber } from "../../lib/utils";
import { BrandLogo } from "../brand/BrandLogo";

export interface SiteFooterProps {
  categories: Category[];
}

export function SiteFooter({ categories }: SiteFooterProps) {
  const year = formatPersianNumber(new Date().getFullYear());

  return (
    <footer className="relative mt-24 border-t border-slate-200/80 bg-white">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-blue-500/40 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand column */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              aria-label="صفحه اصلی رایا جور"
              className="inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2"
            >
              <BrandLogo size="lg" subtitle="فروشگاه تخصصی سخت‌افزار و لوازم دیجیتال" />
            </Link>
            <p className="mt-5 max-w-sm text-[12.5px] leading-7 text-slate-500">
              {BRAND_CONFIG.description}
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              تضمین اصالت کالا و گارانتی معتبر
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2">
            <h2 className="text-[13px] font-extrabold text-slate-900">دسته‌بندی‌ها</h2>
            <ul className="mt-4 space-y-2.5">
              {categories.length > 0 ? (
                categories.slice(0, 8).map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/category/${category.slug}`}
                      className="group inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 transition-colors hover:text-blue-700"
                    >
                      <span>{category.name}</span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        ({formatPersianNumber(category.product_count)})
                      </span>
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link
                    href="/products"
                    className="text-[12.5px] font-medium text-slate-500 transition-colors hover:text-blue-700"
                  >
                    مشاهده همه محصولات
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Smart tools */}
          <div className="lg:col-span-3">
            <h2 className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
              <Sparkles className="h-3.5 w-3.5 text-cyan-600" />
              ابزارهای هوشمند خرید
            </h2>
            <ul className="mt-4 space-y-2.5">
              {BRAND_CONFIG.smartTools.map((tool) => (
                <li key={tool.href}>
                  <Link
                    href={tool.href}
                    className="group inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 transition-colors hover:text-blue-700"
                  >
                    <span>{tool.label}</span>
                    <ArrowLeft className="h-3 w-3 opacity-0 transition-all duration-200 group-hover:-translate-x-0.5 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact / support card */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200/80 bg-[linear-gradient(145deg,#F8FAFC_0%,#FFFFFF_62%,#EFF6FF_100%)] p-5">
              <h2 className="text-[13px] font-extrabold text-slate-900">پشتیبانی خرید</h2>
              <p className="mt-2 text-[11.5px] leading-6 text-slate-500">
                برای انتخاب سازگار قطعات، استعلام گارانتی و پیگیری سفارش با کارشناسان رایا جور در تماس باشید.
              </p>
              <a
                href={BRAND_CONFIG.supportPhoneHref}
                className="mt-4 inline-flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 text-[14px] font-extrabold text-slate-900 shadow-sm ring-1 ring-slate-200/80 transition-all hover:ring-blue-400/50"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Phone className="h-4 w-4" />
                </span>
                <span className="tabular-nums" dir="ltr">
                  {BRAND_CONFIG.supportPhone}
                </span>
              </a>
              <div className="mt-3.5 flex items-center gap-2 text-[11.5px] font-medium text-slate-500">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>{BRAND_CONFIG.workingHours}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-[11.5px] text-slate-500 sm:flex-row">
          <p>
            © {year} {BRAND_CONFIG.nameFa} — تمامی حقوق محفوظ است.
          </p>
          <p className="text-center text-slate-400 sm:text-left">
            قیمت‌ها به تومان و به‌صورت لحظه‌ای از موجودی فروشگاه به‌روزرسانی می‌شوند.
          </p>
        </div>
      </div>
    </footer>
  );
}
