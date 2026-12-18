import type { Metadata } from "next";
import clsx from "clsx";
import {
  AlertTriangle,
  ArrowUpLeft,
  BookOpen,
  Database,
  Search,
  Server,
  ShieldCheck,
  Zap,
} from "lucide-react";

import { api } from "@/lib/api";

export const metadata: Metadata = {
  title: "وضعیت زیرساخت",
};

type HealthResponse = {
  status: "ok" | "degraded";
  service: string;
  checks: {
    postgres: boolean;
    redis: boolean;
    meilisearch: boolean;
  };
};

async function fetchHealth(): Promise<HealthResponse | null> {
  try {
    return await api.get<HealthResponse>("/api/health", { cache: "no-store" });
  } catch {
    return null;
  }
}

type Tone = "ok" | "warn" | "danger";

const badgeTone: Record<Tone, string> = {
  ok: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warn: "border-amber-200 bg-amber-50 text-amber-800",
  danger: "border-rose-200 bg-rose-50 text-rose-700",
};

const dotTone: Record<Tone, string> = {
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  danger: "bg-rose-500",
};

const primaryLink =
  "inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_26px_-16px_rgba(37,99,235,0.9)] transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const secondaryLink =
  "inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-canvas hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

function StatusPill({ ok }: { ok: boolean }) {
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold",
        ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-rose-200 bg-rose-50 text-rose-700",
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        {ok ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
        ) : null}
        <span
          className={clsx(
            "relative inline-flex h-1.5 w-1.5 rounded-full",
            ok ? "bg-emerald-500" : "bg-rose-500",
          )}
        />
      </span>
      {ok ? "متصل" : "قطع"}
    </span>
  );
}

function OverallBadge({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span
      className={clsx(
        "inline-flex w-fit shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold",
        badgeTone[tone],
      )}
    >
      <span className="relative flex h-2 w-2">
        {tone === "ok" ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
        ) : null}
        <span className={clsx("relative inline-flex h-2 w-2 rounded-full", dotTone[tone])} />
      </span>
      {label}
    </span>
  );
}

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/15 bg-white shadow-[0_10px_24px_-14px_rgba(37,99,235,0.55)]"
    >
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="10" height="10" rx="2.5" fill="#2563EB" />
        <rect x="14" y="2" width="10" height="10" rx="2.5" fill="#06B6D4" fillOpacity="0.9" />
        <rect x="2" y="14" width="10" height="10" rx="2.5" fill="#06B6D4" fillOpacity="0.45" />
        <rect x="14.75" y="14.75" width="8.5" height="8.5" rx="2" stroke="#2563EB" strokeWidth="1.5" />
        <circle cx="19" cy="19" r="2" fill="#F97316" />
      </svg>
    </span>
  );
}

export default async function HomePage() {
  const health = await fetchHealth();
  const publicApiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(
    /\/+$/,
    "",
  );

  const checks = {
    backend: health !== null,
    postgres: health?.checks.postgres ?? false,
    redis: health?.checks.redis ?? false,
    meilisearch: health?.checks.meilisearch ?? false,
  };

  const allOk =
    checks.backend &&
    checks.postgres &&
    checks.redis &&
    checks.meilisearch &&
    health?.status === "ok";

  const overall: { tone: Tone; label: string } = !checks.backend
    ? { tone: "danger", label: "بک‌اند در دسترس نیست" }
    : allOk
      ? { tone: "ok", label: "همه سرویس‌ها آماده‌اند" }
      : { tone: "warn", label: "برخی سرویس‌ها قطع هستند" };

  const dependencies = [
    {
      key: "postgres",
      label: "پستگرس",
      latin: "PostgreSQL",
      caption: "پایگاه داده اصلی",
      ok: checks.postgres,
      Icon: Database,
      iconClass: "bg-blue-50 text-primary",
    },
    {
      key: "redis",
      label: "ردیس",
      latin: "Redis",
      caption: "کش و صف وظایف",
      ok: checks.redis,
      Icon: Zap,
      iconClass: "bg-cyan-50 text-accent",
    },
    {
      key: "meilisearch",
      label: "مایلی‌سرچ",
      latin: "Meilisearch",
      caption: "جست‌وجو و فیلترها",
      ok: checks.meilisearch,
      Icon: Search,
      iconClass: "bg-orange-50 text-highlight",
    },
  ];

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-4 py-10 sm:px-6 lg:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-tech-grid" />
        <div className="absolute -top-40 left-1/2 h-[440px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(6,182,212,0.14),transparent)]" />
        <div className="absolute -bottom-40 -right-24 h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.12),transparent)]" />
      </div>

      <header className="mb-6 flex w-full max-w-3xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandMark />
          <div>
            <p className="text-lg font-extrabold leading-6 tracking-tight text-ink">رایا جور</p>
            <p className="text-xs text-ink-muted">راهنمای هوشمند انتخاب و خرید</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted shadow-[0_6px_16px_-12px_rgba(15,23,42,0.35)]">
          <span className="h-1.5 w-1.5 rounded-full bg-highlight" />
          فاز ۱: زیرساخت
        </span>
      </header>

      <main className="w-full max-w-3xl">
        <section className="overflow-hidden rounded-[28px] border border-line bg-surface shadow-card">
          <div className="flex flex-col gap-4 px-5 pb-6 pt-6 sm:flex-row sm:items-start sm:justify-between sm:px-8 sm:pt-8">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
                وضعیت زیرساخت
              </h1>
              <p className="mt-1.5 max-w-md text-sm leading-7 text-ink-muted">
                وضعیت لحظه‌ای بک‌اند و سرویس‌های وابستهٔ رایا جور را از اینجا دنبال کنید.
              </p>
            </div>
            <OverallBadge tone={overall.tone} label={overall.label} />
          </div>

          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="rounded-2xl border border-line bg-canvas/70 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-surface p-4 shadow-[0_12px_30px_-24px_rgba(37,99,235,0.7)]">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                    <Server className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-bold text-ink">بک‌اند</span>
                      <span dir="ltr" className="text-[11px] font-medium text-slate-400">
                        Django + Django Ninja
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">سرویس اصلی و رابط برنامه‌نویسی</p>
                  </div>
                </div>
                <StatusPill ok={checks.backend} />
              </div>

              <div aria-hidden="true" className="hidden h-7 flex-col items-center sm:flex">
                <span className="h-3.5 w-px bg-line" />
                <span className="h-px w-2/3 bg-line" />
                <span className="flex w-2/3 justify-between">
                  <span className="h-3.5 w-px bg-line" />
                  <span className="h-3.5 w-px bg-line" />
                  <span className="h-3.5 w-px bg-line" />
                </span>
              </div>

              <div className="mt-3 grid gap-3 sm:mt-0 sm:grid-cols-3">
                {dependencies.map(({ key, label, latin, caption, ok, Icon, iconClass }) => (
                  <div
                    key={key}
                    className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={clsx(
                          "flex h-9 w-9 items-center justify-center rounded-xl",
                          iconClass,
                        )}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                      </span>
                      <StatusPill ok={ok} />
                    </div>
                    <div>
                      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-ink">{label}</span>
                        <span dir="ltr" className="text-[11px] font-medium text-slate-400">
                          {latin}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">{caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {!checks.backend ? (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800"
              >
                <AlertTriangle className="mt-1 h-4 w-4 shrink-0" />
                <p>
                  ارتباط با بک‌اند برقرار نشد. مطمئن شوید سرویس‌ها با{" "}
                  <code
                    dir="ltr"
                    className="inline-block rounded-md bg-white/80 px-1.5 py-0.5 align-middle font-mono text-xs text-rose-900"
                  >
                    docker compose up --build
                  </code>{" "}
                  اجرا شده‌اند.
                </p>
              </div>
            ) : !allOk ? (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
              >
                <AlertTriangle className="mt-1 h-4 w-4 shrink-0" />
                <p>
                  بک‌اند پاسخ می‌دهد، اما بعضی سرویس‌های وابسته در دسترس نیستند. وضعیت هر سرویس را در
                  بالا ببینید.
                </p>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-4 border-t border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="text-xs leading-6 text-ink-muted">
              فاز ۱: زیرساخت داکر، پایگاه داده و اسکلت بک‌اند و فرانت‌اند
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`${publicApiUrl}/api/docs`}
                target="_blank"
                rel="noreferrer"
                className={primaryLink}
              >
                <BookOpen className="h-4 w-4" />
                مستندات API
                <ArrowUpLeft className="h-3.5 w-3.5 opacity-80" />
              </a>
              <a
                href={`${publicApiUrl}/admin/`}
                target="_blank"
                rel="noreferrer"
                className={secondaryLink}
              >
                <ShieldCheck className="h-4 w-4" />
                پنل مدیریت
                <ArrowUpLeft className="h-3.5 w-3.5 opacity-70" />
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
