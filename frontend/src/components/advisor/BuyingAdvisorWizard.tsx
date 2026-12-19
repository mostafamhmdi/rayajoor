"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  Code2,
  Cpu,
  Gamepad2,
  GraduationCap,
  HardDrive,
  Home,
  Layers,
  Loader2,
  MemoryStick,
  Monitor,
  Palette,
  Printer,
  RefreshCw,
  Scale,
  ShoppingCart,
  Sparkles,
  Target,
  Trophy,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { ApiError, getAdvisorRecommendations } from "../../lib/api";
import { MAX_COMPARE_ITEMS, persistCompareSlugs } from "../../lib/compare";
import type {
  AdvisorCategoryOption,
  AdvisorMatch,
  AdvisorOptions,
  AdvisorRecommendResponse,
} from "../../lib/types";
import {
  calcDiscountPercent,
  cn,
  formatPersianNumber,
  formatSpecChip,
  formatToman,
  parseTomanInput,
  resolveMediaUrl,
} from "../../lib/utils";
import { CompareToggleButton } from "../editorial/CompareToggleButton";

export interface BuyingAdvisorWizardProps {
  options: AdvisorOptions;
}

type WizardStep = 1 | 2 | 3;

const WIZARD_STEPS: Array<{ number: WizardStep; label: string; hint: string }> = [
  { number: 1, label: "دسته‌بندی", hint: "نوع قطعه مورد نیاز" },
  { number: 2, label: "کاربری اصلی", hint: "هدف شما از خرید" },
  { number: 3, label: "بازه بودجه تومانی", hint: "محدوده هزینه" },
];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  monitor: Monitor,
  "hard-drive": HardDrive,
  memory: MemoryStick,
  printer: Printer,
};

const CATEGORY_ICON_THEMES: Record<string, string> = {
  monitors: "border-blue-200/80 bg-blue-50 text-blue-600",
  storage: "border-cyan-200/80 bg-cyan-50 text-cyan-600",
  ram: "border-emerald-200/80 bg-emerald-50 text-emerald-600",
  printers: "border-orange-200/80 bg-orange-50 text-orange-600",
};

const USAGE_ICONS: Record<string, LucideIcon> = {
  code: Code2,
  sports_esports: Gamepad2,
  business_center: Briefcase,
  palette: Palette,
  school: GraduationCap,
  home: Home,
  programming: Code2,
  gaming: Gamepad2,
  office: Briefcase,
  design: Palette,
  student: GraduationCap,
};

const USAGE_DESCRIPTIONS: Record<string, string> = {
  programming:
    "کدنویسی روان، چند پنجره کنار هم و خوانایی بالا برای ساعت‌های طولانی کار",
  gaming:
    "نرخ نوسازی بالا، تأخیر کم و عملکرد پایدار در بازی‌های امروزی",
  office:
    "کارهای اداری، صفحه‌گسترده و چاپ روزمره با بهترین نسبت هزینه به بازدهی",
  design:
    "دقت رنگ بالا، فضای کاری کافی و سرعت پردازش برای طراحی و تدوین",
  student:
    "انتخابی اقتصادی و قابل‌اعتماد برای کلاس‌های آنلاین و پروژه‌های درسی",
  home:
    "نیازهای خانگی، سرگرمی و مطالعه با مصرف بهینه و کارکرد آسان",
};

const RANK_LABELS = [
  "انتخاب اول",
  "پیشنهاد دوم",
  "پیشنهاد سوم",
  "پیشنهاد چهارم",
  "پیشنهاد پنجم",
];

const RANK_BADGE_THEMES = [
  "border-orange-200/90 bg-orange-50 text-orange-700",
  "border-slate-200/90 bg-slate-100 text-slate-700",
  "border-blue-200/90 bg-blue-50 text-blue-700",
  "border-slate-200/90 bg-slate-50 text-slate-600",
  "border-slate-200/90 bg-slate-50 text-slate-600",
];

const RANK_CIRCLE_THEMES = [
  "bg-[linear-gradient(135deg,#F97316_0%,#EA580C_100%)] text-white shadow-[0_10px_20px_-10px_rgba(249,115,22,0.8)]",
  "bg-[linear-gradient(135deg,#1E293B_0%,#0F172A_100%)] text-white shadow-[0_10px_20px_-10px_rgba(15,23,42,0.8)]",
  "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.8)]",
  "bg-slate-100 text-slate-600",
  "bg-slate-100 text-slate-600",
];

function describeBudget(min: number | null, max: number | null): string {
  if (min !== null && max !== null) {
    return `از ${formatToman(min)} تا ${formatToman(max)}`;
  }
  if (min !== null) return `بیش از ${formatToman(min)}`;
  if (max !== null) return `تا ${formatToman(max)}`;
  return "بدون محدودیت بودجه";
}

function getMatchAvailability(match: AdvisorMatch) {
  const price =
    match.price_toman > 0
      ? match.price_toman
      : (match.recommended_variant?.price_toman ?? match.product.min_price_toman);
  const callForPrice =
    match.availability_status === "call_for_price" || price <= 0;
  const stockQuantity = match.recommended_variant?.stock_quantity;
  const inStock =
    !callForPrice &&
    match.availability_status === "in_stock" &&
    (typeof stockQuantity === "number" ? stockQuantity > 0 : match.product.has_stock);
  return { price, callForPrice, inStock };
}

/* -------------------------------------------------------------------------- */
/* Wizard                                                                     */
/* -------------------------------------------------------------------------- */

export function BuyingAdvisorWizard({ options }: BuyingAdvisorWizardProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<WizardStep>(1);
  const [categorySlug, setCategorySlug] = useState("");
  const [usageKey, setUsageKey] = useState("");
  const [presetIndex, setPresetIndex] = useState<number | null>(null);
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<AdvisorRecommendResponse | null>(null);

  const categories = options.categories ?? [];
  const usages = options.usages ?? [];

  const selectedCategory = useMemo(
    () => categories.find((category) => category.slug === categorySlug) ?? null,
    [categories, categorySlug],
  );
  const selectedUsage = useMemo(
    () => usages.find((usage) => usage.key === usageKey) ?? null,
    [usages, usageKey],
  );

  const parsedMin = parseTomanInput(minBudget);
  const parsedMax = parseTomanInput(maxBudget);
  const normalizedMin = parsedMin !== null && parsedMin > 0 ? parsedMin : null;
  const normalizedMax = parsedMax !== null && parsedMax > 0 ? parsedMax : null;
  const budgetInvalid =
    normalizedMin !== null &&
    normalizedMax !== null &&
    normalizedMin > normalizedMax;

  const compareAllSlugs = useMemo(() => {
    const slugs: string[] = [];
    for (const match of results?.results ?? []) {
      const slug = match.product.slug;
      if (slug && !slugs.includes(slug)) slugs.push(slug);
      if (slugs.length >= MAX_COMPARE_ITEMS) break;
    }
    return slugs;
  }, [results]);

  useEffect(() => {
    if (!error) return;
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categorySlug, usageKey, minBudget, maxBudget]);

  const scrollToWizardTop = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleSelectCategory = (slug: string) => {
    if (slug !== categorySlug) {
      setPresetIndex(null);
      setMinBudget("");
      setMaxBudget("");
    }
    setCategorySlug(slug);
  };

  const handleSelectPreset = (index: number, minToman: number, maxToman: number | null) => {
    setPresetIndex(index);
    setMinBudget(minToman > 0 ? String(minToman) : "");
    setMaxBudget(maxToman !== null && maxToman > 0 ? String(maxToman) : "");
  };

  const handleCustomBudgetChange = (field: "min" | "max", value: string) => {
    setPresetIndex(null);
    if (field === "min") setMinBudget(value);
    else setMaxBudget(value);
  };

  const handleSubmit = async () => {
    if (!categorySlug || !usageKey) return;
    if (budgetInvalid) {
      setError("حداقل بودجه نمی‌تواند بیشتر از حداکثر بودجه باشد.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const response = await getAdvisorRecommendations({
        category_slug: categorySlug,
        usage_tag: usageKey,
        min_budget_toman: normalizedMin,
        max_budget_toman: normalizedMax,
        limit: 5,
      });
      setResults(response);
      scrollToWizardTop();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.detail
          : "دریافت پیشنهاد هوشمند ناموفق بود؛ لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRestart = () => {
    setStep(1);
    setCategorySlug("");
    setUsageKey("");
    setPresetIndex(null);
    setMinBudget("");
    setMaxBudget("");
    setResults(null);
    setError(null);
    setLoading(false);
    scrollToWizardTop();
  };

  const handleEditBudget = () => {
    setResults(null);
    setError(null);
    setStep(3);
    scrollToWizardTop();
  };

  const handleCompareAll = () => {
    if (compareAllSlugs.length < 2) return;
    persistCompareSlugs(compareAllSlugs, {}, true);
    router.push(`/compare?slugs=${encodeURIComponent(compareAllSlugs.join(","))}`);
  };

  if (categories.length === 0 || usages.length === 0) {
    return (
      <div
        dir="rtl"
        className="rounded-[30px] border border-slate-200/80 bg-white p-8 text-center shadow-[0_32px_80px_-52px_rgba(15,23,42,0.5)]"
      >
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-200/80 bg-blue-50 text-blue-600">
          <Sparkles className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-[17px] font-black text-slate-950">
          گزینه‌های مشاور هوشمند در حال بارگذاری است
        </h2>
        <p className="mx-auto mt-2 max-w-md text-[12px] leading-7 text-slate-500">
          در حال حاضر امکان دریافت پیکربندی مشاور وجود ندارد. لطفاً چند لحظه بعد
          دوباره تلاش کنید یا از میان محصولات فروشگاه انتخاب کنید.
        </p>
        <Link
          href="/products"
          className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-[12px] font-extrabold text-white transition-colors hover:bg-blue-500"
        >
          مشاهده محصولات فروشگاه
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div ref={rootRef} dir="rtl" className="relative z-10 scroll-mt-24">
      <section className="overflow-hidden rounded-[30px] border border-slate-200/80 bg-white shadow-[0_36px_90px_-54px_rgba(15,23,42,0.55)]">
        {/* Progress bar */}
        {!results ? (
          <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-7 sm:py-5">
            <div className="overflow-x-auto pb-1">
              <ol className="flex min-w-max items-center gap-2 sm:min-w-0 sm:gap-3">
                {WIZARD_STEPS.map((wizardStep, index) => {
                  const active = step === wizardStep.number;
                  const completed = step > wizardStep.number;
                  return (
                    <Fragment key={wizardStep.number}>
                      <li className="flex items-center">
                        <button
                          type="button"
                          disabled={!completed || loading}
                          onClick={() => completed && !loading && setStep(wizardStep.number)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40",
                            completed && !loading
                              ? "cursor-pointer hover:bg-white"
                              : "cursor-default",
                          )}
                        >
                          <span
                            className={cn(
                              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11.5px] font-black tabular-nums transition-all duration-200",
                              active
                                ? "border-blue-600 bg-blue-600 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.8)]"
                                : completed
                                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-700"
                                  : "border-slate-200 bg-white text-slate-400",
                            )}
                          >
                            {completed ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              formatPersianNumber(wizardStep.number)
                            )}
                          </span>
                          <span className="flex flex-col">
                            <span
                              className={cn(
                                "whitespace-nowrap text-[10.5px] font-extrabold leading-5 sm:text-[11.5px]",
                                active
                                  ? "text-slate-950"
                                  : completed
                                    ? "text-slate-700"
                                    : "text-slate-400",
                              )}
                            >
                              {formatPersianNumber(wizardStep.number)}. {wizardStep.label}
                            </span>
                            <span
                              className={cn(
                                "hidden text-[9.5px] font-medium leading-4 sm:block",
                                active ? "text-blue-600" : "text-slate-400",
                              )}
                            >
                              {wizardStep.hint}
                            </span>
                          </span>
                        </button>
                      </li>
                      {index < WIZARD_STEPS.length - 1 ? (
                        <li aria-hidden="true" className="min-w-4 flex-1">
                          <span
                            className={cn(
                              "block h-0.5 w-full rounded-full transition-colors duration-300",
                              step > wizardStep.number ? "bg-emerald-400/70" : "bg-slate-200",
                            )}
                          />
                        </li>
                      ) : null}
                    </Fragment>
                  );
                })}
              </ol>
            </div>
          </div>
        ) : null}

        {/* Loading shimmer */}
        {loading ? (
          <div className="p-5 sm:p-7" aria-busy="true" aria-live="polite">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50 text-blue-600">
                <Loader2 className="h-4 w-4 animate-spin" />
              </span>
              <div>
                <h2 className="text-[15px] font-black text-slate-950">
                  در حال تحلیل نیاز شما و بررسی محصولات موجود…
                </h2>
                <p className="mt-0.5 text-[11px] leading-6 text-slate-500">
                  تطبیق کاربری، بودجه و موجودی لحظه‌ای فروشگاه
                </p>
              </div>
            </div>
            <div className="mt-5 space-y-3.5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`advisor-skeleton-${index}`}
                  className="flex animate-pulse flex-col gap-4 rounded-[24px] border border-slate-200/70 bg-slate-50/60 p-4 lg:flex-row lg:items-center"
                >
                  <span className="h-36 w-full shrink-0 rounded-2xl bg-slate-200/70 lg:h-28 lg:w-44" />
                  <span className="flex flex-1 flex-col gap-2.5">
                    <span className="h-3 w-24 rounded bg-slate-200/80" />
                    <span className="h-4 w-3/4 rounded bg-slate-200/80" />
                    <span className="h-3 w-1/2 rounded bg-slate-200/70" />
                    <span className="flex flex-wrap gap-2">
                      <span className="h-6 w-20 rounded-full bg-slate-200/70" />
                      <span className="h-6 w-28 rounded-full bg-slate-200/70" />
                      <span className="h-6 w-24 rounded-full bg-slate-200/70" />
                    </span>
                  </span>
                  <span className="hidden h-24 w-40 shrink-0 rounded-2xl bg-slate-200/70 lg:block" />
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Results */}
        {!loading && results ? (
          <div className="p-5 sm:p-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-3 py-1.5 text-[10.5px] font-extrabold text-orange-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  پیشنهاد هوشمند رایا جور
                </span>
                <h2 className="mt-3 text-[19px] font-black leading-9 tracking-tight text-slate-950 sm:text-[22px]">
                  بهترین گزینه‌ها برای {results.category_name}
                </h2>
                <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-7 text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                    <Target className="h-3.5 w-3.5 text-blue-600" />
                    کاربری: {results.usage_label}
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 tabular-nums">
                    <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                    بودجه: {describeBudget(results.min_budget_toman, results.max_budget_toman)}
                  </span>
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-slate-400 tabular-nums">
                  {formatPersianNumber(results.total_candidates)} گزینه موجود بررسی شد و
                  {" "}
                  {formatPersianNumber(results.results.length)} پیشنهاد برتر انتخاب شد.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCompareAll}
                  disabled={compareAllSlugs.length < 2}
                  title={
                    compareAllSlugs.length < 2
                      ? "برای مقایسه گروهی حداقل ۲ پیشنهاد لازم است"
                      : "مقایسه همه پیشنهادهای برتر در یک جدول"
                  }
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[12px] font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
                    compareAllSlugs.length < 2
                      ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
                      : "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.9)] hover:brightness-110",
                  )}
                >
                  <Scale className="h-4 w-4" />
                  مقایسه همه پیشنهادها با هم
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 text-[12px] font-extrabold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/45"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  شروع مجدد مشاور
                </button>
              </div>
            </div>

            {results.results.length === 0 ? (
              <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-[26px] border border-dashed border-slate-300/80 bg-slate-50/70 px-5 py-12 text-center">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-200/80 bg-orange-50 text-orange-600">
                  <AlertCircle className="h-6 w-6" />
                </span>
                <h3 className="text-[15px] font-black text-slate-950">
                  با این کاربری و بودجه، گزینه موجودی پیدا نکردیم
                </h3>
                <p className="max-w-md text-[12px] leading-7 text-slate-500">
                  بازه بودجه را کمی بازتر کنید یا کاربری دیگری را امتحان کنید؛
                  همیشه می‌توانید همه محصولات دسته «{results.category_name}» را نیز
                  مستقیم مشاهده کنید.
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleEditBudget}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-[12px] font-extrabold text-white transition-colors hover:bg-blue-500"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    تغییر بودجه
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-[12px] font-extrabold text-slate-600 transition-colors hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    شروع مجدد
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {results.results.map((match, index) => {
                  const rank = index + 1;
                  const { price, callForPrice, inStock } = getMatchAvailability(match);
                  const compareAtCandidate =
                    match.recommended_variant?.compare_at_price_toman ??
                    match.product.compare_at_price_toman ??
                    null;
                  const compareAt =
                    compareAtCandidate && compareAtCandidate > price
                      ? compareAtCandidate
                      : null;
                  const discountPercent = Math.round(
                    match.recommended_variant?.discount_percent &&
                      match.recommended_variant.discount_percent > 0
                      ? match.recommended_variant.discount_percent
                      : calcDiscountPercent(price, compareAt),
                  );
                  const imageSrc = resolveMediaUrl(match.product.primary_image_url);
                  const variantTitle =
                    (match.variant_title || match.recommended_variant?.title || "").trim();
                  const specChips = (match.product.key_specs ?? [])
                    .map((spec) => formatSpecChip(spec))
                    .filter((spec): spec is string => Boolean(spec))
                    .slice(0, 4);
                  const matchPercent = Math.max(
                    0,
                    Math.min(100, Math.round(Number(match.match_score) || 0)),
                  );
                  const productHref = `/products/${match.product.slug}`;

                  return (
                    <motion.article
                      key={`${match.product.slug}-${rank}`}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      className="relative overflow-hidden rounded-[26px] border border-slate-200/80 bg-white p-4 shadow-[0_22px_54px_-44px_rgba(15,23,42,0.45)] transition-colors duration-200 hover:border-blue-300/70 sm:p-5"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
                        {/* Product image */}
                        <div className="relative w-full shrink-0 lg:w-[220px]">
                          <Link
                            href={productHref}
                            aria-label={match.product.title}
                            className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200/70 bg-[radial-gradient(circle_at_50%_18%,#ffffff_0%,#f8fafc_46%,#eef2f7_100%)] p-4"
                          >
                            {imageSrc ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={imageSrc}
                                alt={match.product.title}
                                loading="lazy"
                                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.04]"
                              />
                            ) : (
                              <Layers className="h-10 w-10 text-slate-300" />
                            )}
                          </Link>
                          <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/90 px-2 py-1 text-[9.5px] font-extrabold text-slate-700 shadow-sm backdrop-blur">
                            <Trophy className="h-3 w-3 text-orange-500" />
                            {RANK_LABELS[index] ?? `رتبه ${formatPersianNumber(rank)}`}
                          </span>
                        </div>

                        {/* Body */}
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold",
                                RANK_BADGE_THEMES[index] ?? RANK_BADGE_THEMES[4],
                              )}
                            >
                              <span
                                className={cn(
                                  "inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black tabular-nums",
                                  RANK_CIRCLE_THEMES[index] ?? RANK_CIRCLE_THEMES[4],
                                )}
                              >
                                {formatPersianNumber(rank)}
                              </span>
                              {RANK_LABELS[index] ?? `رتبه ${formatPersianNumber(rank)}`}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-700 tabular-nums">
                              <Sparkles className="h-3 w-3" />
                              تطابق {formatPersianNumber(matchPercent)}٪
                            </span>
                            {match.product.brand_name ? (
                              <span className="inline-flex items-center rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                                {match.product.brand_name}
                              </span>
                            ) : null}
                          </div>

                          <Link
                            href={productHref}
                            className="mt-3 line-clamp-2 text-[15px] font-black leading-8 text-slate-950 transition-colors hover:text-blue-700 sm:text-[16px]"
                          >
                            {match.product.title}
                          </Link>

                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] font-semibold text-slate-400">
                            {variantTitle ? (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-1 text-slate-600">
                                نسخه: {variantTitle}
                              </span>
                            ) : null}
                            {match.product.english_title ? (
                              <span dir="ltr" className="truncate tracking-wide">
                                {match.product.english_title}
                              </span>
                            ) : null}
                          </div>

                          {specChips.length > 0 ? (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              {specChips.map((chip, chipIndex) => (
                                <span
                                  key={`${chip}-${chipIndex}`}
                                  className="inline-flex items-center rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-[10.5px] font-semibold leading-none text-slate-600 tabular-nums"
                                >
                                  {chip}
                                </span>
                              ))}
                            </div>
                          ) : null}

                          {match.match_reasons.length > 0 ? (
                            <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                              {match.match_reasons.map((reason, reasonIndex) => (
                                <span
                                  key={`${reason}-${reasonIndex}`}
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold leading-5",
                                    reasonIndex % 3 === 0
                                      ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
                                      : reasonIndex % 3 === 1
                                        ? "border-cyan-200/80 bg-cyan-50 text-cyan-700"
                                        : "border-blue-200/80 bg-blue-50 text-blue-700",
                                  )}
                                >
                                  <Check className="h-3 w-3 shrink-0" />
                                  {reason}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>

                        {/* Price + CTAs */}
                        <div className="flex w-full shrink-0 flex-col justify-between gap-3 border-t border-slate-100 pt-4 lg:w-[216px] lg:border-r lg:border-t-0 lg:pr-5 lg:pt-0">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              {discountPercent > 0 ? (
                                <span className="inline-flex items-center rounded-full border border-orange-200/80 bg-orange-50 px-2 py-0.5 text-[9.5px] font-extrabold text-orange-700 tabular-nums">
                                  {formatPersianNumber(discountPercent)}٪ تخفیف
                                </span>
                              ) : null}
                              {compareAt ? (
                                <span className="text-[11px] font-medium text-slate-400 line-through tabular-nums">
                                  {formatToman(compareAt)}
                                </span>
                              ) : null}
                            </div>
                            <div
                              className={cn(
                                "mt-1.5 text-[19px] font-black tracking-tight tabular-nums",
                                callForPrice ? "text-slate-600" : "text-slate-950",
                              )}
                            >
                              {callForPrice ? "استعلام قیمت" : formatToman(price)}
                            </div>
                            <div className="mt-2 flex items-center gap-1.5 text-[10.5px] font-bold">
                              {inStock ? (
                                <>
                                  <span className="relative flex h-2 w-2 shrink-0">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                                  </span>
                                  <span className="text-emerald-700">موجود و آماده ارسال</span>
                                </>
                              ) : callForPrice ? (
                                <>
                                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                                  <span className="text-amber-700">استعلام قیمت با فروشنده</span>
                                </>
                              ) : (
                                <>
                                  <span className="h-2 w-2 rounded-full bg-slate-300" />
                                  <span className="text-slate-500">ناموجود</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col gap-2">
                            <Link
                              href={productHref}
                              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] px-4 text-[12px] font-extrabold text-white shadow-[0_14px_26px_-16px_rgba(37,99,235,0.9)] transition-all duration-200 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2"
                            >
                              <ShoppingCart className="h-4 w-4" />
                              مشاهده و خرید
                            </Link>
                            <CompareToggleButton
                              slug={match.product.slug}
                              productTitle={match.product.title}
                              className="w-full"
                            />
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {/* Wizard steps */}
        {!loading && !results ? (
          <div className="p-5 sm:p-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`advisor-step-${step}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {step === 1 ? (
                  <div>
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <h2 className="text-[18px] font-black leading-9 tracking-tight text-slate-950 sm:text-[20px]">
                          چه نوع قطعه‌ای را می‌خواهید انتخاب کنید؟
                        </h2>
                        <p className="mt-1.5 text-[12px] leading-7 text-slate-500">
                          دسته‌بندی مورد نظر خود را انتخاب کنید تا گزینه‌های موجود و
                          بازه‌های بودجه متناسب با آن نمایش داده شود.
                        </p>
                      </div>
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[10.5px] font-bold text-slate-500 tabular-nums">
                        <Cpu className="h-3.5 w-3.5 text-blue-600" />
                        {formatPersianNumber(categories.length)} دسته‌بندی فعال
                      </span>
                    </div>

                    <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                      {categories.map((category) => (
                        <CategoryCard
                          key={category.slug}
                          category={category}
                          selected={categorySlug === category.slug}
                          onSelect={() => handleSelectCategory(category.slug)}
                        />
                      ))}
                    </div>

                    <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
                      <button
                        type="button"
                        disabled={!categorySlug}
                        onClick={() => categorySlug && setStep(2)}
                        className={cn(
                          "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-[12.5px] font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
                          categorySlug
                            ? "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.9)] hover:brightness-110"
                            : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400",
                        )}
                      >
                        مرحله بعد: کاربری اصلی
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : null}

                {step === 2 && selectedCategory ? (
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[10.5px] font-extrabold text-slate-600">
                          <CategoryIcon
                            icon={selectedCategory.icon_name}
                            className="h-3.5 w-3.5 text-blue-600"
                          />
                          دسته‌بندی انتخابی: {selectedCategory.name}
                        </div>
                        <h2 className="mt-3 text-[18px] font-black leading-9 tracking-tight text-slate-950 sm:text-[20px]">
                          کاربری اصلی شما از این قطعه چیست؟
                        </h2>
                        <p className="mt-1.5 text-[12px] leading-7 text-slate-500">
                          با انتخاب کاربری، وزن‌دهی تطبیق بر اساس ویژگی‌های مهم همان
                          کار انجام می‌شود.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex h-9 w-fit items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 text-[11px] font-bold text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-800"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                        تغییر دسته‌بندی
                      </button>
                    </div>

                    <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {usages.map((usage) => {
                        const selected = usageKey === usage.key;
                        return (
                          <button
                            key={usage.key}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setUsageKey(usage.key)}
                            className={cn(
                              "group relative flex h-full flex-col items-start gap-2.5 rounded-2xl border p-4 text-right transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2 sm:p-5",
                              selected
                                ? "border-blue-500/70 bg-blue-50/50 shadow-[0_20px_44px_-34px_rgba(37,99,235,0.7)] ring-2 ring-blue-500/15"
                                : "border-slate-200/80 bg-white hover:-translate-y-0.5 hover:border-blue-300/70 hover:bg-blue-50/20",
                            )}
                          >
                            <div className="flex w-full items-start justify-between gap-2">
                              <span
                                className={cn(
                                  "inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition-colors",
                                  selected
                                    ? "border-blue-500/30 bg-blue-600 text-white"
                                    : "border-slate-200/80 bg-slate-50 text-blue-600 group-hover:border-blue-200 group-hover:bg-blue-50",
                                )}
                              >
                                <UsageIcon icon={usage.icon} keyName={usage.key} />
                              </span>
                              <span
                                className={cn(
                                  "inline-flex h-6 w-6 items-center justify-center rounded-full border transition-all",
                                  selected
                                    ? "border-blue-600 bg-blue-600 text-white"
                                    : "border-slate-200 bg-white text-transparent",
                                )}
                              >
                                <Check className="h-3.5 w-3.5" />
                              </span>
                            </div>
                            <span className="mt-1 block text-[13.5px] font-extrabold leading-7 text-slate-950">
                              {usage.label}
                            </span>
                            <span className="block text-[11px] font-medium leading-6 text-slate-500">
                              {USAGE_DESCRIPTIONS[usage.key] ??
                                "مناسب استفاده روزمره و نیازهای عمومی"}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-5 text-[12px] font-extrabold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                      >
                        <ArrowRight className="h-4 w-4" />
                        مرحله قبل
                      </button>
                      <button
                        type="button"
                        disabled={!usageKey}
                        onClick={() => usageKey && setStep(3)}
                        className={cn(
                          "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-[12.5px] font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
                          usageKey
                            ? "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.9)] hover:brightness-110"
                            : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400",
                        )}
                      >
                        مرحله بعد: بازه بودجه
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : null}

                {step === 3 && selectedCategory ? (
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[10.5px] font-extrabold text-slate-600">
                            <CategoryIcon
                              icon={selectedCategory.icon_name}
                              className="h-3.5 w-3.5 text-blue-600"
                            />
                            {selectedCategory.name}
                          </span>
                          {selectedUsage ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/70 bg-blue-50 px-2.5 py-1.5 text-[10.5px] font-extrabold text-blue-700">
                              <UsageIcon
                                icon={selectedUsage.icon}
                                keyName={selectedUsage.key}
                                className="h-3.5 w-3.5"
                              />
                              {selectedUsage.label}
                            </span>
                          ) : null}
                        </div>
                        <h2 className="mt-3 text-[18px] font-black leading-9 tracking-tight text-slate-950 sm:text-[20px]">
                          بازه بودجه تومانی خود را انتخاب کنید
                        </h2>
                        <p className="mt-1.5 text-[12px] leading-7 text-slate-500">
                          یکی از بازه‌های پیشنهادی زیر را برگزینید یا مبلغ دلخواه خود را
                          وارد کنید. قیمت‌ها به تومان و لحظه‌ای از فروشگاه خوانده می‌شود.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex h-9 w-fit items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 text-[11px] font-bold text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-800"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                        تغییر کاربری
                      </button>
                    </div>

                    <div className="mt-5">
                      <span className="text-[11px] font-extrabold text-slate-700">
                        بازه‌های پیشنهادی برای {selectedCategory.name}
                      </span>
                      <div className="mt-2.5 flex flex-wrap gap-2.5">
                        {(selectedCategory.budget_presets ?? []).map((preset, index) => {
                          const active = presetIndex === index;
                          return (
                            <button
                              key={`${preset.label}-${index}`}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                handleSelectPreset(index, preset.min_toman, preset.max_toman)
                              }
                              className={cn(
                                "inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-[11.5px] font-extrabold transition-all duration-200 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
                                active
                                  ? "border-blue-600 bg-blue-600 text-white shadow-[0_14px_26px_-16px_rgba(37,99,235,0.9)]"
                                  : "border-slate-200/90 bg-white text-slate-600 hover:border-blue-300/80 hover:bg-blue-50/50 hover:text-blue-700",
                              )}
                            >
                              {active ? (
                                <Check className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Wallet className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              )}
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:p-5">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-[11px] font-extrabold text-slate-700">
                          یا بازه دلخواه خود را وارد کنید (تومان)
                        </span>
                        <span className="text-[10px] font-medium text-slate-400">
                          اختیاری؛ برای دیدن همه گزینه‌ها می‌توانید خالی بگذارید.
                        </span>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1.5 block text-[10.5px] font-bold text-slate-500">
                            حداقل بودجه
                          </span>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              value={minBudget}
                              onChange={(event) =>
                                handleCustomBudgetChange("min", event.target.value)
                              }
                              placeholder="مثلاً 10,000,000"
                              className="h-12 w-full rounded-xl border border-slate-200/90 bg-white pl-16 pr-3.5 text-left text-[12.5px] font-bold text-slate-800 tabular-nums outline-none transition-all placeholder:font-medium placeholder:text-slate-300 focus:border-blue-500/60 focus:ring-4 focus:ring-blue-500/10"
                            />
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[10.5px] font-bold text-slate-400">
                              تومان
                            </span>
                          </div>
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-[10.5px] font-bold text-slate-500">
                            حداکثر بودجه
                          </span>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              value={maxBudget}
                              onChange={(event) =>
                                handleCustomBudgetChange("max", event.target.value)
                              }
                              placeholder="مثلاً 25,000,000"
                              className="h-12 w-full rounded-xl border border-slate-200/90 bg-white pl-16 pr-3.5 text-left text-[12.5px] font-bold text-slate-800 tabular-nums outline-none transition-all placeholder:font-medium placeholder:text-slate-300 focus:border-blue-500/60 focus:ring-4 focus:ring-blue-500/10"
                            />
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[10.5px] font-bold text-slate-400">
                              تومان
                            </span>
                          </div>
                        </label>
                      </div>
                      <div
                        className={cn(
                          "mt-3 flex items-center gap-1.5 text-[10.5px] font-bold",
                          budgetInvalid ? "text-rose-600" : "text-slate-500",
                        )}
                      >
                        <Wallet
                          className={cn(
                            "h-3.5 w-3.5",
                            budgetInvalid ? "text-rose-500" : "text-emerald-600",
                          )}
                        />
                        {budgetInvalid
                          ? "حداقل بودجه نمی‌تواند بیشتر از حداکثر بودجه باشد."
                          : `بازه انتخابی: ${describeBudget(normalizedMin, normalizedMax)}`}
                      </div>
                    </div>

                    {error ? (
                      <div
                        role="alert"
                        className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200/80 bg-rose-50/60 px-4 py-3 text-[11.5px] font-semibold leading-6 text-rose-700"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        {error}
                      </div>
                    ) : null}

                    <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-5 text-[12px] font-extrabold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                      >
                        <ArrowRight className="h-4 w-4" />
                        مرحله قبل
                      </button>
                      <button
                        type="button"
                        disabled={!usageKey || budgetInvalid || loading}
                        onClick={handleSubmit}
                        className={cn(
                          "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-7 text-[12.5px] font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2",
                          !usageKey || budgetInvalid
                            ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
                            : "bg-[linear-gradient(135deg,#2563EB_0%,#1D4ED8_100%)] text-white shadow-[0_16px_30px_-16px_rgba(37,99,235,0.95)] hover:brightness-110",
                        )}
                      >
                        <Sparkles className="h-4 w-4" />
                        شروع پیشنهاد هوشمند
                      </button>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        ) : null}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Small presentational helpers                                               */
/* -------------------------------------------------------------------------- */

function CategoryIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[icon] ?? Cpu;
  return <Icon className={className} />;
}

function UsageIcon({
  icon,
  keyName,
  className,
}: {
  icon: string;
  keyName: string;
  className?: string;
}) {
  const Icon = USAGE_ICONS[icon] ?? USAGE_ICONS[keyName] ?? Cpu;
  return <Icon className={className ?? "h-5 w-5"} />;
}

function CategoryCard({
  category,
  selected,
  onSelect,
}: {
  category: AdvisorCategoryOption;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = CATEGORY_ICONS[category.icon_name] ?? Cpu;
  const iconTheme =
    CATEGORY_ICON_THEMES[category.slug] ??
    "border-blue-200/80 bg-blue-50 text-blue-600";

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "group relative flex h-full flex-col items-start overflow-hidden rounded-[24px] border p-5 text-right transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/45 focus-visible:ring-offset-2 sm:p-6",
        selected
          ? "border-blue-500/70 bg-blue-50/40 shadow-[0_26px_56px_-38px_rgba(37,99,235,0.7)] ring-2 ring-blue-500/15"
          : "border-slate-200/80 bg-white hover:-translate-y-0.5 hover:border-blue-300/70 hover:shadow-[0_22px_48px_-38px_rgba(15,23,42,0.4)]",
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -left-10 -top-12 h-32 w-32 rounded-full blur-2xl transition-opacity duration-300",
          selected ? "bg-blue-200/50 opacity-100" : "bg-slate-100 opacity-0 group-hover:opacity-100",
        )}
      />

      <div className="relative flex w-full items-start justify-between gap-3">
        <span
          className={cn(
            "inline-flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm transition-transform duration-300 group-hover:scale-105",
            iconTheme,
          )}
        >
          <Icon className="h-7 w-7 stroke-[1.7]" />
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 text-[10px] font-extrabold text-slate-600 tabular-nums">
          {formatPersianNumber(category.product_count)} محصول
        </span>
      </div>

      <h3 className="relative mt-4 text-[17px] font-black tracking-tight text-slate-950">
        {category.name}
      </h3>
      <p className="relative mt-1.5 line-clamp-2 text-[11.5px] leading-7 text-slate-500">
        {category.description}
      </p>

      <div className="relative mt-4 flex w-full items-center justify-between gap-2 border-t border-slate-200/70 pt-3.5">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-[11px] font-extrabold transition-colors",
            selected ? "text-blue-700" : "text-slate-500 group-hover:text-blue-700",
          )}
        >
          {selected ? (
            <>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                <Check className="h-3 w-3" />
              </span>
              انتخاب شد
            </>
          ) : (
            "انتخاب این دسته‌بندی"
          )}
        </span>
        <ArrowLeft
          className={cn(
            "h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1",
            selected ? "text-blue-600" : "text-slate-300 group-hover:text-blue-600",
          )}
        />
      </div>
    </button>
  );
}
