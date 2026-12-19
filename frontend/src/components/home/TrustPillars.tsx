import type { LucideIcon } from "lucide-react";
import { Compass, Scale, ShieldCheck, Truck } from "lucide-react";

import { BRAND_CONFIG, type TrustIconKey } from "../../config/brand";
import { cn } from "../../lib/utils";

const ICON_MAP: Record<TrustIconKey, LucideIcon> = {
  shield: ShieldCheck,
  advisor: Compass,
  shipping: Truck,
  compare: Scale,
};

const TINTS = [
  "border-blue-100 bg-blue-50 text-blue-600",
  "border-cyan-100 bg-cyan-50 text-cyan-600",
  "border-emerald-100 bg-emerald-50 text-emerald-600",
  "border-slate-200 bg-slate-100 text-slate-600",
];

export function TrustPillars() {
  return (
    <section
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      aria-labelledby="homepage-trust-title"
    >
      <div className="mb-6">
        <h2
          id="homepage-trust-title"
          className="text-[22px] font-black tracking-tight text-slate-950 sm:text-[26px]"
        >
          چرا خرید از رایا جور مطمئن است؟
        </h2>
        <p className="mt-2 max-w-xl text-[12.5px] leading-7 text-slate-500">
          از انتخاب تا تحویل، شفافیت قیمت و اصالت کالا را در تمام مراحل خرید تضمین می‌کنیم.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BRAND_CONFIG.trustGuarantees.map((item, index) => {
          const Icon = ICON_MAP[item.icon] ?? ShieldCheck;
          return (
            <div
              key={item.title}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/75 p-5 shadow-[0_16px_40px_-34px_rgba(15,23,42,0.35)] backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-500/30 hover:bg-white hover:shadow-[0_18px_40px_-18px_rgba(37,99,235,0.16)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full bg-blue-100/50 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
              />
              <span
                className={cn(
                  "relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition-transform duration-300 group-hover:scale-105",
                  TINTS[index % TINTS.length],
                )}
              >
                <Icon className="h-5 w-5 stroke-[1.7]" />
              </span>
              <h3 className="relative mt-4 text-[13.5px] font-extrabold text-slate-950">
                {item.title}
              </h3>
              <p className="relative mt-2 text-[11.5px] leading-6 text-slate-500">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
