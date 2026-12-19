"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  CreditCard,
  Home,
  Info,
  Loader2,
  Package,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserRound,
} from "lucide-react";

import { ApiError, getCartApi, submitTestCheckoutApi } from "../../lib/api";
import {
  dispatchCartUpdated,
  type CartUpdatedDetail,
} from "../../lib/cart-events";
import type {
  Cart,
  TestCheckoutRequest,
  TestCheckoutResponse,
} from "../../lib/types";
import {
  CART_EVENT,
  cn,
  formatPersianNumber,
  formatToman,
  resolveMediaUrl,
  toEnglishDigits,
} from "../../lib/utils";
import { Button, buttonVariants } from "../ui/Button";

type CheckoutField = keyof CheckoutFormState;
type PaymentChoice = "test" | "gateway";

interface CheckoutFormState {
  customer_name: string;
  customer_phone: string;
  postal_code: string;
  shipping_address_text: string;
  notes: string;
}

type FieldErrors = Partial<Record<CheckoutField, string>>;

const INITIAL_FORM: CheckoutFormState = {
  customer_name: "",
  customer_phone: "",
  postal_code: "",
  shipping_address_text: "",
  notes: "",
};

const FIELD_ORDER: CheckoutField[] = [
  "customer_name",
  "customer_phone",
  "postal_code",
  "shipping_address_text",
];

const INPUT_CLASS =
  "h-12 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 text-[13px] font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20";
const TEXTAREA_CLASS =
  "w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-3 text-[13px] font-semibold leading-7 text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20";

function normalizePhone(value: string): string {
  return toEnglishDigits(value).replace(/[\s\-()]/g, "");
}

function normalizePostalCode(value: string): string {
  return toEnglishDigits(value).replace(/[\s-]/g, "");
}

function validateCheckoutForm(form: CheckoutFormState): FieldErrors {
  const errors: FieldErrors = {};

  const name = form.customer_name.trim();
  if (!name) {
    errors.customer_name = "نام و نام خانوادگی را وارد کنید.";
  } else if (name.length < 3) {
    errors.customer_name = "نام و نام خانوادگی را کامل‌تر وارد کنید.";
  }

  const phone = normalizePhone(form.customer_phone);
  if (!phone) {
    errors.customer_phone = "شماره موبایل را وارد کنید.";
  } else if (!/^09\d{9}$/.test(phone)) {
    errors.customer_phone = "شماره موبایل باید ۱۱ رقم و با 09 شروع شود.";
  }

  const postalCode = normalizePostalCode(form.postal_code);
  if (!postalCode) {
    errors.postal_code = "کد پستی را وارد کنید.";
  } else if (!/^\d{10}$/.test(postalCode)) {
    errors.postal_code = "کد پستی باید دقیقاً ۱۰ رقم باشد.";
  }

  const address = form.shipping_address_text.trim();
  if (!address) {
    errors.shipping_address_text = "آدرس کامل پستی را وارد کنید.";
  } else if (address.length < 10) {
    errors.shipping_address_text = "آدرس پستی را کامل‌تر وارد کنید (حداقل ۱۰ کاراکتر).";
  }

  return errors;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.detail) return error.detail;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1 text-[10.5px] font-bold text-rose-600"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}

function OrderConfirmation({ order }: { order: TestCheckoutResponse }) {
  const gatewayLabel =
    order.transaction.gateway === "mock"
      ? "درگاه آزمایشی (Mock)"
      : order.transaction.gateway;
  const transactionStatus =
    order.transaction.status === "initiated"
      ? "ایجادشده (آزمایشی)"
      : order.transaction.status;

  return (
    <div dir="rtl" className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="relative overflow-hidden rounded-[30px] border border-emerald-200/80 bg-white shadow-[0_34px_84px_-58px_rgba(5,150,105,0.6)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#059669_0%,#10B981_50%,#06B6D4_100%)]"
        />
        <div className="p-5 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600 shadow-[0_18px_38px_-24px_rgba(5,150,105,0.65)]">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-[10.5px] font-extrabold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              پیش‌سفارش آزمایشی ثبت شد
            </span>
            <h1 className="mt-4 text-[22px] font-black leading-9 tracking-tight text-slate-950 sm:text-[27px]">
              سفارش شما با موفقیت ثبت شد
            </h1>
            <p className="mt-2 max-w-xl text-[12px] leading-7 text-slate-500">
              {order.message ||
                "سفارش آزمایشی با موفقیت ثبت شد؛ درگاه پرداخت در حالت آزمایشی است و پرداخت واقعی انجام نشده است."}
            </p>

            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-slate-50/80 px-4 py-3">
              <span className="text-[11px] font-bold text-slate-500">
                شماره پیگیری سفارش
              </span>
              <span
                dir="ltr"
                className="text-[17px] font-black tracking-wide text-blue-700 tabular-nums"
              >
                {order.order_number}
              </span>
            </div>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-5">
            <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:col-span-2">
              <div className="flex items-center gap-2 text-[10.5px] font-bold text-slate-400">
                <UserRound className="h-3.5 w-3.5" />
                گیرنده سفارش
              </div>
              <p className="mt-2 text-[12.5px] font-extrabold text-slate-900">
                {order.customer_name}
              </p>
              <p className="mt-1 text-[11.5px] font-bold text-slate-600">
                <span dir="ltr" className="inline-block tabular-nums">
                  {order.customer_phone}
                </span>
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:col-span-3">
              <div className="flex items-center gap-2 text-[10.5px] font-bold text-slate-400">
                <Truck className="h-3.5 w-3.5" />
                نشانی ارسال
              </div>
              <p className="mt-2 text-[11.5px] font-semibold leading-7 text-slate-700">
                {order.shipping_address_text}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500">
                <span className="font-bold">کد پستی:</span>
                <span dir="ltr" className="font-bold text-slate-700 tabular-nums">
                  {order.postal_code || "—"}
                </span>
              </div>
              {order.notes ? (
                <p className="mt-2 border-t border-slate-200/70 pt-2 text-[10.5px] leading-6 text-slate-500">
                  توضیحات: {order.notes}
                </p>
              ) : null}
            </section>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
              <h2 className="flex items-center gap-2 text-[12px] font-black text-slate-800">
                <Package className="h-4 w-4 text-blue-600" />
                اقلام سفارش
              </h2>
              <span className="text-[10.5px] font-bold text-slate-400 tabular-nums">
                {formatPersianNumber(order.items.length)} ردیف کالا
              </span>
            </div>
            <ul className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    {item.product_slug ? (
                      <Link
                        href={`/products/${item.product_slug}`}
                        className="text-[12px] font-extrabold text-slate-900 transition-colors hover:text-blue-700"
                      >
                        {item.product_title_snapshot}
                      </Link>
                    ) : (
                      <span className="text-[12px] font-extrabold text-slate-900">
                        {item.product_title_snapshot}
                      </span>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-slate-400">
                      <span className="inline-flex max-w-[220px] items-center rounded-md border border-blue-200/60 bg-blue-50/70 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                        <span className="truncate">
                          {item.variant_title_snapshot || "نسخه استاندارد"}
                        </span>
                      </span>
                      <span className="tabular-nums">
                        {formatPersianNumber(item.quantity)} عدد ×{" "}
                        {formatToman(item.unit_price_toman)}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-[12.5px] font-black text-slate-950 tabular-nums">
                    {formatToman(item.line_total_toman)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
              <span>جمع اقلام</span>
              <span className="font-bold text-slate-700 tabular-nums">
                {formatToman(order.subtotal_toman)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
              <span>هزینه ارسال</span>
              <span className="font-bold text-slate-700 tabular-nums">
                {order.shipping_toman > 0
                  ? formatToman(order.shipping_toman)
                  : "رایگان آزمایشی"}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-3">
              <span className="text-[12.5px] font-black text-slate-900">
                جمع کل سفارش
              </span>
              <span className="text-[19px] font-black tracking-tight text-slate-950 tabular-nums">
                {formatToman(order.total_toman)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/products"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                className: "rounded-2xl",
              })}
            >
              بازگشت به فروشگاه
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className={buttonVariants({
                variant: "secondary",
                size: "lg",
                className: "rounded-2xl",
              })}
            >
              <Home className="h-4 w-4" />
              صفحه اصلی
            </Link>
          </div>

          <p className="mt-4 text-center text-[10px] leading-6 text-slate-400">
            تراکنش: {gatewayLabel} · وضعیت: {transactionStatus} · شناسه تراکنش:{" "}
            <span className="tabular-nums">
              {formatPersianNumber(order.transaction.id)}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export function CheckoutWorkspace() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<CheckoutFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentChoice>("test");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [order, setOrder] = useState<TestCheckoutResponse | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const loadCart = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getCartApi();
      setCart(data);
    } catch (error) {
      setLoadError(
        getErrorMessage(
          error,
          "دریافت سبد خرید ناموفق بود؛ اتصال خود را بررسی کرده و دوباره تلاش کنید.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  /* Keep the summary in sync if the cart drawer mutates items on this page. */
  useEffect(() => {
    const handleCartUpdated: EventListener = (event) => {
      const detail = (event as CustomEvent<CartUpdatedDetail>).detail;
      if (detail?.cart) {
        setCart(detail.cart);
        if (detail.cart.items.length > 0) setLoadError(null);
      }
    };
    window.addEventListener(CART_EVENT, handleCartUpdated);
    return () => window.removeEventListener(CART_EVENT, handleCartUpdated);
  }, []);

  useEffect(() => {
    if (!order) return;
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      // Ignore environments without smooth scrolling.
    }
  }, [order]);

  const handleFieldChange =
    (field: CheckoutField) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setForm((previous) => ({ ...previous, [field]: value }));
      setErrors((previous) =>
        previous[field] ? { ...previous, [field]: undefined } : previous,
      );
      if (submitError) setSubmitError(null);
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const fieldErrors = validateCheckoutForm(form);
    setErrors(fieldErrors);
    const firstErrorField = FIELD_ORDER.find((field) => fieldErrors[field]);
    if (firstErrorField) {
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${firstErrorField}"]`)
        ?.focus();
      return;
    }

    if (!cart || cart.items.length === 0) {
      setSubmitError("سبد خرید شما خالی است؛ ابتدا محصولی به سبد اضافه کنید.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: TestCheckoutRequest = {
        customer_name: form.customer_name.trim(),
        customer_phone: normalizePhone(form.customer_phone),
        postal_code: normalizePostalCode(form.postal_code),
        shipping_address_text: form.shipping_address_text.trim(),
        notes: form.notes.trim(),
      };
      const result = await submitTestCheckoutApi(payload);

      /* Reset the live header badge and cart snapshot immediately. */
      dispatchCartUpdated({
        itemsCount: 0,
        subtotalToman: 0,
        sessionKey: result.session_key,
        cart: {
          session_key: result.session_key,
          items: [],
          items_count: 0,
          subtotal_toman: 0,
        },
      });

      setOrder(result);
      setCart(null);
      setForm(INITIAL_FORM);
    } catch (error) {
      setSubmitError(
        getErrorMessage(
          error,
          "ثبت پیش‌سفارش آزمایشی ناموفق بود؛ لطفاً دوباره تلاش کنید.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    return <OrderConfirmation order={order} />;
  }

  const items = cart?.items ?? [];
  const hasItems = items.length > 0;
  const showLoadError = !loading && Boolean(loadError) && !cart;
  const showEmpty = !loading && !showLoadError && !hasItems;

  return (
    <div dir="rtl" className="relative pb-16 sm:pb-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[380px] bg-[radial-gradient(68%_70%_at_82%_0%,rgba(37,99,235,0.09)_0%,rgba(6,182,212,0.05)_38%,rgba(248,250,252,0)_100%)]"
      />

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        {/* Breadcrumb */}
        <nav
          aria-label="مسیر صفحه"
          className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500"
        >
          <Link href="/" className="transition-colors hover:text-blue-700">
            خانه
          </Link>
          <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />
          <span className="text-slate-800">ثبت پیش‌سفارش</span>
        </nav>

        {/* Page header */}
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-[10.5px] font-extrabold text-blue-700">
              <ReceiptText className="h-3.5 w-3.5" />
              تسویه حساب پیش‌سفارش
            </span>
            <h1 className="mt-3 text-[24px] font-black tracking-tight text-slate-950 sm:text-[30px]">
              ثبت پیش‌سفارش و تسویه حساب
            </h1>
            <p className="mt-2 max-w-2xl text-[12.5px] leading-7 text-slate-500">
              اطلاعات گیرنده و نشانی ارسال را وارد کنید؛ سفارش شما به‌صورت
              پیش‌سفارش آزمایشی ثبت و در پایگاه‌داده فروشگاه ذخیره می‌شود.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-bold text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/70 px-3 py-1.5 text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              اطلاعات شما محفوظ است
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-slate-600">
              <Truck className="h-3.5 w-3.5 text-blue-600" />
              ارسال سراسری
            </span>
          </div>
        </div>

        {/* Phase-1 status banner */}
        <div
          role="note"
          className="relative mt-6 overflow-hidden rounded-2xl border border-blue-200/70 bg-[linear-gradient(135deg,#EFF6FF_0%,#ECFEFF_60%,#FFFFFF_100%)] p-4 shadow-[0_18px_44px_-38px_rgba(37,99,235,0.55)] sm:p-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-10 -top-14 h-36 w-36 rounded-full bg-cyan-300/25 blur-3xl"
          />
          <div className="relative flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/90 bg-white text-blue-600 shadow-sm">
              <Info className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[13px] font-extrabold text-slate-900">
                  وضعیت نسخه آزمایشی (فاز ۱) — پرداخت واقعی فعال نیست
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-0.5 text-[9.5px] font-extrabold text-orange-700">
                  به‌زودی در نسخه بعد
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-7 text-slate-600">
                در نسخه بعدی، ورود با کد یک‌بارمصرف پیامکی (SMS OTP) و پرداخت
                آنلاین از طریق درگاه‌های بانکی ایرانی (زرین‌پال / آیدی‌پی) فعال
                خواهد شد. در حال حاضر با ثبت این فرم، یک{" "}
                <strong className="font-extrabold text-slate-800">
                  پیش‌سفارش آزمایشی (Test Order)
                </strong>{" "}
                مستقیماً در پایگاه‌داده فروشگاه ثبت می‌شود (سفارش، اقلام سفارش و
                تراکنش پرداخت آزمایشی) و هیچ مبلغی از حساب شما کسر نمی‌شود.
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 grid gap-6 lg:grid-cols-12"
          >
            <span className="sr-only">در حال بارگذاری سبد خرید…</span>
            <div className="space-y-5 lg:col-span-7 xl:col-span-8">
              <div className="h-72 animate-pulse rounded-[26px] border border-slate-200/70 bg-white/70" />
              <div className="h-52 animate-pulse rounded-[26px] border border-slate-200/70 bg-white/70" />
            </div>
            <div className="lg:col-span-5 xl:col-span-4">
              <div className="h-80 animate-pulse rounded-[26px] border border-slate-200/70 bg-white/70" />
            </div>
          </div>
        ) : showLoadError ? (
          <div className="mt-8 flex flex-col items-center rounded-[30px] border border-rose-200/80 bg-white px-5 py-14 text-center shadow-[0_26px_64px_-56px_rgba(15,23,42,0.45)]">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-rose-600">
              <AlertCircle className="h-8 w-8" />
            </span>
            <h2 className="mt-5 text-[18px] font-black tracking-tight text-slate-950">
              دریافت سبد خرید ناموفق بود
            </h2>
            <p className="mt-2 max-w-md text-[12px] leading-7 text-slate-500">
              {loadError}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => void loadCart()}
                className="rounded-xl"
              >
                <RotateCcw className="h-4 w-4" />
                تلاش دوباره
              </Button>
              <Link
                href="/products"
                className={buttonVariants({
                  variant: "secondary",
                  size: "md",
                  className: "rounded-xl",
                })}
              >
                مشاهده محصولات فروشگاه
              </Link>
            </div>
          </div>
        ) : showEmpty ? (
          <div className="mt-8 flex flex-col items-center rounded-[30px] border border-dashed border-slate-300/80 bg-white px-5 py-14 text-center shadow-[0_26px_64px_-56px_rgba(15,23,42,0.45)] sm:py-16">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-200/70 bg-blue-50 text-blue-600 shadow-[0_18px_38px_-26px_rgba(37,99,235,0.55)]">
              <ShoppingBag className="h-8 w-8" />
            </span>
            <h2 className="mt-5 text-[19px] font-black tracking-tight text-slate-950">
              سبد خرید شما خالی است
            </h2>
            <p className="mt-2 max-w-md text-[12px] leading-7 text-slate-500">
              برای ثبت پیش‌سفارش، ابتدا محصول موردنظر خود را از فروشگاه انتخاب و
              به سبد خرید اضافه کنید.
            </p>
            <Link
              href="/products"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                className: "mt-6 rounded-2xl",
              })}
            >
              مشاهده محصولات فروشگاه
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Right column: shipping form */}
            <form
              id="checkout-test-form"
              ref={formRef}
              onSubmit={handleSubmit}
              noValidate
              className="space-y-5 lg:col-span-7 xl:col-span-8"
            >
              <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_28px_68px_-54px_rgba(15,23,42,0.5)]">
                <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200/70 bg-blue-50 text-blue-600">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-[14px] font-black text-slate-950">
                      اطلاعات گیرنده و نشانی ارسال
                    </h2>
                    <p className="mt-0.5 text-[10.5px] font-semibold text-slate-400">
                      فیلدهای دارای علامت ستاره الزامی هستند.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="customer_name"
                      className="mb-1.5 block text-[11.5px] font-extrabold text-slate-700"
                    >
                      نام و نام خانوادگی <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="customer_name"
                      name="customer_name"
                      type="text"
                      autoComplete="name"
                      value={form.customer_name}
                      onChange={handleFieldChange("customer_name")}
                      placeholder="مثلاً: سارا محمدی"
                      aria-invalid={Boolean(errors.customer_name)}
                      aria-describedby={
                        errors.customer_name ? "customer_name-error" : undefined
                      }
                      className={cn(
                        INPUT_CLASS,
                        errors.customer_name &&
                          "border-rose-300 bg-rose-50/30 focus:border-rose-400 focus:ring-rose-500/15",
                      )}
                    />
                    <FieldError
                      id="customer_name-error"
                      message={errors.customer_name}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="customer_phone"
                      className="mb-1.5 block text-[11.5px] font-extrabold text-slate-700"
                    >
                      شماره موبایل <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="customer_phone"
                      name="customer_phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      dir="ltr"
                      maxLength={15}
                      value={form.customer_phone}
                      onChange={handleFieldChange("customer_phone")}
                      placeholder="09123456789"
                      aria-invalid={Boolean(errors.customer_phone)}
                      aria-describedby={
                        errors.customer_phone ? "customer_phone-error" : undefined
                      }
                      className={cn(
                        INPUT_CLASS,
                        "text-left tabular-nums",
                        errors.customer_phone &&
                          "border-rose-300 bg-rose-50/30 focus:border-rose-400 focus:ring-rose-500/15",
                      )}
                    />
                    <FieldError
                      id="customer_phone-error"
                      message={errors.customer_phone}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="postal_code"
                      className="mb-1.5 block text-[11.5px] font-extrabold text-slate-700"
                    >
                      کد پستی ۱۰ رقمی <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="postal_code"
                      name="postal_code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      dir="ltr"
                      maxLength={12}
                      value={form.postal_code}
                      onChange={handleFieldChange("postal_code")}
                      placeholder="1234567890"
                      aria-invalid={Boolean(errors.postal_code)}
                      aria-describedby={
                        errors.postal_code ? "postal_code-error" : undefined
                      }
                      className={cn(
                        INPUT_CLASS,
                        "text-left tabular-nums",
                        errors.postal_code &&
                          "border-rose-300 bg-rose-50/30 focus:border-rose-400 focus:ring-rose-500/15",
                      )}
                    />
                    <FieldError
                      id="postal_code-error"
                      message={errors.postal_code}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="shipping_address_text"
                      className="mb-1.5 block text-[11.5px] font-extrabold text-slate-700"
                    >
                      آدرس کامل پستی <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="shipping_address_text"
                      name="shipping_address_text"
                      rows={3}
                      autoComplete="street-address"
                      value={form.shipping_address_text}
                      onChange={handleFieldChange("shipping_address_text")}
                      placeholder="استان، شهر، خیابان، پلاک، واحد و کد پستی محل تحویل"
                      aria-invalid={Boolean(errors.shipping_address_text)}
                      aria-describedby={
                        errors.shipping_address_text
                          ? "shipping_address_text-error"
                          : undefined
                      }
                      className={cn(
                        TEXTAREA_CLASS,
                        "min-h-[100px] resize-y",
                        errors.shipping_address_text &&
                          "border-rose-300 bg-rose-50/30 focus:border-rose-400 focus:ring-rose-500/15",
                      )}
                    />
                    <FieldError
                      id="shipping_address_text-error"
                      message={errors.shipping_address_text}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="notes"
                      className="mb-1.5 block text-[11.5px] font-extrabold text-slate-700"
                    >
                      توضیحات سفارش{" "}
                      <span className="font-semibold text-slate-400">(اختیاری)</span>
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      rows={2}
                      value={form.notes}
                      onChange={handleFieldChange("notes")}
                      placeholder="مثلاً زنگ واحد، ساعت تحویل ترجیحی یا توضیح بسته‌بندی"
                      className={cn(TEXTAREA_CLASS, "min-h-[72px] resize-y")}
                    />
                  </div>
                </div>
              </section>

              {/* Payment method preview */}
              <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_28px_68px_-54px_rgba(15,23,42,0.5)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200/70 bg-blue-50 text-blue-600">
                      <CreditCard className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[14px] font-black text-slate-950">
                        روش پرداخت
                      </h2>
                      <p className="mt-0.5 text-[10.5px] font-semibold text-slate-400">
                        فاز ۱: فقط ثبت پیش‌سفارش آزمایشی فعال است.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    تست امن بدون پرداخت واقعی
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="روش پرداخت"
                  className="space-y-2.5 p-5 sm:p-6"
                >
                  <label
                    className={cn(
                      "relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors",
                      paymentMethod === "test"
                        ? "border-blue-500/70 bg-blue-50/50 ring-2 ring-blue-500/10"
                        : "border-slate-200/90 bg-white hover:border-blue-300/70",
                    )}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value="test"
                      checked={paymentMethod === "test"}
                      onChange={() => setPaymentMethod("test")}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                        paymentMethod === "test"
                          ? "border-blue-600"
                          : "border-slate-300",
                      )}
                    >
                      {paymentMethod === "test" ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[12.5px] font-extrabold text-slate-900">
                          ثبت پیش‌سفارش آزمایشی (حالت تست فاز ۱)
                        </span>
                        <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-700">
                          فعال
                        </span>
                      </span>
                      <span className="mt-1 block text-[11px] leading-6 text-slate-500">
                        سفارش در پایگاه‌داده فروشگاه ثبت می‌شود و تراکنش آزمایشی
                        (Mock) ایجاد می‌گردد؛ هیچ پرداخت واقعی انجام نمی‌شود.
                      </span>
                    </span>
                  </label>

                  <label
                    aria-disabled="true"
                    className="flex cursor-not-allowed items-start gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 opacity-75"
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value="gateway"
                      disabled
                      tabIndex={-1}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[12.5px] font-extrabold text-slate-600">
                          پرداخت آنلاین شاپرک (زرین‌پال / آیدی‌پی)
                        </span>
                        <span className="rounded-full border border-orange-200/80 bg-orange-50 px-2 py-0.5 text-[9.5px] font-extrabold text-orange-700">
                          به‌زودی
                        </span>
                      </span>
                      <span className="mt-1 block text-[11px] leading-6 text-slate-400">
                        اتصال امن به درگاه بانکی و تأیید تراکنش در نسخه بعدی فعال
                        می‌شود.
                      </span>
                    </span>
                  </label>
                </div>
              </section>
            </form>

            {/* Left column: sticky order summary */}
            <aside className="lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
              <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_32px_78px_-54px_rgba(15,23,42,0.55)]">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[linear-gradient(135deg,#F8FAFC_0%,#EFF6FF_100%)] px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white bg-white text-blue-600 shadow-sm">
                      <ReceiptText className="h-4 w-4" />
                    </span>
                    <h2 className="text-[13.5px] font-black text-slate-950">
                      خلاصه سفارش
                    </h2>
                  </div>
                  <span className="inline-flex items-center rounded-full border border-blue-200/70 bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-blue-700 tabular-nums">
                    {formatPersianNumber(cart?.items_count ?? 0)} قلم
                  </span>
                </div>

                <div className="max-h-[320px] space-y-2.5 overflow-y-auto px-4 py-4 sm:px-5">
                  {items.map((item) => {
                    const imageSrc = resolveMediaUrl(item.image_url);
                    return (
                      <div
                        key={item.item_id}
                        className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/40 p-2.5"
                      >
                        <span className="relative inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white bg-white">
                          {imageSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imageSrc}
                              alt={item.product_title}
                              loading="lazy"
                              className="h-full w-full object-contain p-1"
                            />
                          ) : (
                            <Package className="h-5 w-5 text-slate-300" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-[11.5px] font-extrabold text-slate-800">
                            {item.product_title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                            <span className="inline-flex max-w-[150px] items-center rounded-md border border-blue-200/60 bg-blue-50/70 px-1.5 py-0.5 text-[9.5px] font-bold text-blue-700">
                              <span className="truncate">
                                {item.variant_title || "نسخه استاندارد"}
                              </span>
                            </span>
                            <span className="tabular-nums">
                              {formatPersianNumber(item.quantity)} ×{" "}
                              {formatToman(item.unit_price_toman)}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11.5px] font-black text-slate-900 tabular-nums">
                          {formatToman(item.line_total_toman)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-100 px-5 py-4">
                  <dl className="space-y-2.5 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">جمع اقلام</dt>
                      <dd className="font-extrabold text-slate-800 tabular-nums">
                        {formatToman(cart?.subtotal_toman ?? 0)}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="shrink-0 text-slate-500">هزینه ارسال</dt>
                      <dd className="text-left text-[10.5px] font-semibold leading-5 text-slate-500">
                        محاسبه در مرحله تأیید نهایی / رایگان آزمایشی
                      </dd>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-3.5">
                      <dt className="text-[12.5px] font-black text-slate-900">
                        جمع کل سبد خرید
                      </dt>
                      <dd className="text-[19px] font-black tracking-tight text-slate-950 tabular-nums">
                        {formatToman(cart?.subtotal_toman ?? 0)}
                      </dd>
                    </div>
                  </dl>

                  {submitError ? (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/90 px-3.5 py-2.5 text-[11px] font-bold leading-6 text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span className="min-w-0 flex-1">{submitError}</span>
                    </div>
                  ) : null}

                  <Button
                    type="submit"
                    form="checkout-test-form"
                    variant="primary"
                    size="lg"
                    disabled={submitting || !hasItems}
                    className="mt-4 h-12 w-full rounded-2xl text-[13px] shadow-[0_16px_34px_-16px_rgba(37,99,235,0.8)]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        در حال ثبت پیش‌سفارش…
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        ثبت نهایی پیش‌سفارش آزمایشی
                      </>
                    )}
                  </Button>

                  <p className="mt-3 flex items-start gap-1.5 text-[10px] font-semibold leading-5 text-slate-400">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                    با ثبت این فرم، سفارش آزمایشی در پایگاه‌داده ذخیره می‌شود و
                    پرداخت واقعی انجام نمی‌گیرد.
                  </p>
                </div>
              </section>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
