import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  Cpu,
  HardDrive,
  Layers,
  Monitor,
  Printer,
} from "lucide-react";

import type { Category } from "../../lib/types";
import { cn, formatPersianNumber } from "../../lib/utils";

export interface CategoryGridProps {
  categories: Category[];
}

const ICON_MAP: Record<string, LucideIcon> = {
  monitors: Monitor,
  storage: HardDrive,
  ram: Cpu,
  printers: Printer,
};

const TINT_MAP: Record<string, string> = {
  monitors: "border-blue-100 bg-blue-50 text-blue-600",
  storage: "border-cyan-100 bg-cyan-50 text-cyan-600",
  ram: "border-emerald-100 bg-emerald-50 text-emerald-600",
  printers: "border-orange-100 bg-orange-50 text-orange-600",
};

export function CategoryGrid({ categories }: CategoryGridProps) {
  return (
    <section
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      aria-labelledby="homepage-categories-title"
    >
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2
            id="homepage-categories-title"
            className="text-[22px] font-black tracking-tight text-slate-950 sm:text-[26px]"
          >
            دسته‌بندی‌های تخصصی فروشگاه
          </h2>
          <p className="mt-2 max-w-xl text-[12.5px] leading-7 text-slate-500">
            از نمایشگر حرفه‌ای تا حافظه پرسرعت و پرینتر مطمئن؛ سریع به قفسه مورد نیازتان برسید.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-flex w-fit items-center gap-1.5 text-[12px] font-bold text-blue-700 transition-colors hover:text-blue-800"
        >
          مشاهده همه محصولات
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>

      {categories.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => {
            const Icon = ICON_MAP[category.slug] ?? Layers;
            const tint =
              TINT_MAP[category.slug] ?? "border-slate-200 bg-slate-50 text-slate-600";
            return (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_16px_40px_-34px_rgba(15,23,42,0.35)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-[0_18px_40px_-15px_rgba(37,99,235,0.18)]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] origin-right scale-x-0 bg-gradient-to-l from-blue-600 via-cyan-500 to-cyan-400 transition-transform duration-300 group-hover:scale-x-100"
                />

                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "inline-flex h-12 w-12 items-center justify-center rounded-2xl border transition-transform duration-300 group-hover:scale-105",
                      tint,
                    )}
                  >
                    <Icon className="h-[22px] w-[22px] stroke-[1.7]" />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10.5px] font-bold text-slate-500">
                    <span className="text-slate-900 tabular-nums">
                      {formatPersianNumber(category.product_count)}
                    </span>
                    محصول
                  </span>
                </div>

                <h3 className="mt-4 text-[15px] font-extrabold text-slate-950 transition-colors duration-200 group-hover:text-blue-700">
                  {category.name}
                </h3>
                <p className="mt-1.5 line-clamp-2 min-h-[2.75rem] text-[11.5px] leading-6 text-slate-500">
                  {category.description || "مشاهده محصولات و قیمت لحظه‌ای تومانی این دسته"}
                </p>

                <span className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-blue-700">
                  ورود به دسته
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
            <Layers className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-bold text-slate-800">
            دسته‌بندی‌ها هنوز ثبت نشده‌اند
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-[11.5px] leading-6 text-slate-500">
            پس از بارگذاری داده‌های فروشگاه، دسته‌بندی‌های تخصصی رایا جور در این بخش نمایش داده می‌شوند.
          </p>
        </div>
      )}
    </section>
  );
}
