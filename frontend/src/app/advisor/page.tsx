import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";

import { BuyingAdvisorWizard } from "../../components/advisor/BuyingAdvisorWizard";
import { JsonLd } from "../../components/seo/JsonLd";
import { getAdvisorOptions } from "../../lib/api";
import { buildBreadcrumbSchema } from "../../lib/seo";

export const metadata: Metadata = {
  title: "مشاور هوشمند خرید سخت‌افزار",
  description:
    "در ۳۰ ثانیه بهترین مانیتور، هارد و SSD، رم یا پرینتر موجود فروشگاه رایا جور را بر اساس کاربری و بودجه تومانی خود پیدا کنید.",
  alternates: {
    canonical: "/advisor",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "رایا جور",
    url: "/advisor",
    title: "مشاور هوشمند خرید سخت‌افزار | رایا جور",
    description:
      "در ۳۰ ثانیه بهترین مانیتور، هارد و SSD، رم یا پرینتر موجود فروشگاه رایا جور را بر اساس کاربری و بودجه تومانی خود پیدا کنید.",
  },
};

export default async function AdvisorPage() {
  const options = await getAdvisorOptions();

  return (
    <div dir="rtl" className="pb-16 sm:pb-20">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "خانه", path: "/" },
          { name: "مشاور هوشمند خرید", path: "/advisor" },
        ])}
      />
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#0B1220_0%,#111C36_48%,#1E3A8A_115%)] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid opacity-[0.18] [background-size:22px_22px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full bg-[#06B6D4]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-[#2563EB]/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-72 rounded-full bg-[#2563EB]/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-7 sm:px-6 sm:pb-24 sm:pt-9 lg:px-8">
          <nav
            aria-label="مسیر صفحه"
            className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-400"
          >
            <Link href="/" className="transition-colors hover:text-white">
              خانه
            </Link>
            <ChevronLeft className="h-3 w-3 text-slate-600" />
            <span className="text-slate-200">مشاور هوشمند خرید</span>
          </nav>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1.5 text-[10.5px] font-extrabold text-orange-200 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-orange-300" />
                مشاور هوشمند خرید رایا جور
              </span>

              <h1 className="mt-4 text-[1.75rem] font-black leading-[1.5] tracking-tight sm:text-[2.35rem]">
                مشاور هوشمند خرید{" "}
                <span className="bg-[linear-gradient(90deg,#93C5FD_0%,#67E8F9_100%)] bg-clip-text text-transparent">
                  سخت‌افزار
                </span>
              </h1>

              <p className="mt-3 max-w-2xl text-[13px] leading-8 text-slate-300 sm:text-[14px]">
                در ۳۰ ثانیه بهترین قطعات موجود فروشگاه را پیدا کنید؛ کافی است نوع
                قطعه، کاربری اصلی و بازه بودجه تومانی خود را انتخاب کنید تا
                پیشنهادهای برتر با دلیل تطابق و قیمت لحظه‌ای به شما نمایش داده شود.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10.5px] font-bold text-slate-200 backdrop-blur">
                  <Zap className="h-3.5 w-3.5 text-cyan-300" />
                  ۳ گام ساده و سریع
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10.5px] font-bold text-slate-200 backdrop-blur">
                  <Wallet className="h-3.5 w-3.5 text-emerald-300" />
                  قیمت زنده تومانی
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10.5px] font-bold text-slate-200 backdrop-blur">
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-300" />
                  پیشنهاد بر اساس موجودی واقعی
                </span>
              </div>
            </div>

            <Link
              href="/compare"
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-[11.5px] font-extrabold text-white backdrop-blur transition-colors hover:border-white/30 hover:bg-white/[0.12]"
            >
              مقایسه محصولات انتخاب‌شده
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:-mt-12 sm:px-6 lg:px-8">
        <BuyingAdvisorWizard options={options} />
      </div>
    </div>
  );
}
