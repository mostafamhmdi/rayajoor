import type { Metadata } from "next";

import { CheckoutWorkspace } from "../../components/cart/CheckoutWorkspace";

export const metadata: Metadata = {
  title: "ثبت پیش‌سفارش و تسویه حساب",
  description:
    "تکمیل اطلاعات گیرنده و نشانی ارسال برای ثبت پیش‌سفارش آزمایشی در فروشگاه تخصصی رایا جور.",
  alternates: {
    canonical: "/checkout",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function CheckoutPage() {
  return <CheckoutWorkspace />;
}
