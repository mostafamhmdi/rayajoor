import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Monitor,
  Sparkles,
  Wallet,
} from "lucide-react";

import { buttonVariants } from "../ui/Button";

const PREVIEW_STEPS = [
  {
    icon: Monitor,
    label: "دسته‌بندی",
    value: "مانیتور حرفه‌ای",
    tone: "border-blue-100 bg-blue-50 text-blue-600",
  },
  {
    icon: Sparkles,
    label: "کاربرد اصلی",
    value: "برنامه‌نویسی و طراحی",
    tone: "border-cyan-100 bg-cyan-50 text-cyan-600",
  },
  {
    icon: Wallet,
    label: "بودجه تومانی",
    value: "تا ۲۵٬۰۰۰٬۰۰۰ تومان",
    tone: "border-emerald-100 bg-emerald-50 text-emerald-600",
  },
] as const;

export function AdvisorBanner() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="advisor-promo-title">
      <div className="relative overflow-hidden rounded-[28px] border border-blue-200/70 bg-[linear-gradient(135deg,#EFF6FF_0%,#ECFEFF_52%,#F8FAFC_100%)] p-7 shadow-[0_30px_80px_-48px_rgba(37,99,235,0.3)] sm:p-9 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid-soft opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-cyan-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 bottom-0 h-56 w-56 rounded-full bg-blue-300/20 blur-3xl"
        />

        <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200/80 bg-white/80 px-3 py-1.5 text-[11px] font-extrabold text-cyan-700 shadow-sm backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              مشاور هوشمند خرید رایا جور
            </span>

            <h2
              id="advisor-promo-title"
              className="mt-5 text-balance text-[24px] font-black leading-[1.55] tracking-tight text-slate-950 sm:text-[28px]"
            >
              مطمئن نیستید کدام قطعه مناسب سیستم‌تان است؟
            </h2>

            <p className="mt-3 max-w-xl text-[13px] leading-8 text-slate-600">
              فقط سه انتخاب ساده: دسته‌بندی، کاربرد و بودجه تومانی. مشاور رایا جور از بین
              محصولات موجود، بهترین گزینه‌ها را با دلیل شفاف به شما پیشنهاد می‌دهد.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/advisor"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "rounded-2xl px-6",
                })}
              >
                شروع مشاوره هوشمند خرید
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <span className="text-[11.5px] font-medium leading-6 text-slate-500">
                رایگان، بدون نیاز به ثبت‌نام و مبتنی بر موجودی واقعی انبار
              </span>
            </div>
          </div>

          {/* Crisp white preview wizard widget */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-white/90 bg-white/90 p-5 shadow-[0_24px_60px_-30px_rgba(37,99,235,0.35)] backdrop-blur-xl">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <span className="text-[12px] font-extrabold text-slate-900">
                  پیش‌نمایش مشاور خرید
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  ۳ گام تا انتخاب
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-1.5 text-[10.5px] font-bold">
                <span className="rounded-lg border border-blue-100 bg-blue-50/80 px-2.5 py-1.5 text-blue-700">
                  دسته
                </span>
                <ArrowLeft className="h-3 w-3 shrink-0 text-slate-300" />
                <span className="rounded-lg border border-cyan-100 bg-cyan-50/80 px-2.5 py-1.5 text-cyan-700">
                  کاربرد
                </span>
                <ArrowLeft className="h-3 w-3 shrink-0 text-slate-300" />
                <span className="rounded-lg border border-emerald-100 bg-emerald-50/80 px-2.5 py-1.5 text-emerald-700">
                  بودجه
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {PREVIEW_STEPS.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.label}
                      className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-white px-3 py-2.5 shadow-[0_8px_20px_-18px_rgba(15,23,42,0.35)]"
                    >
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${step.tone}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10px] font-medium text-slate-400">
                          {step.label}
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] font-bold text-slate-800">
                          {step.value}
                        </span>
                      </div>
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3 py-2.5 text-[11px] font-bold text-emerald-700">
                <Check className="h-3.5 w-3.5 shrink-0" />
                نتیجه: پیشنهاد گزینه‌های موجود با دلیل شفاف
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
