import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { BRAND_CONFIG } from "../config/brand";
import { getCategories } from "../lib/api";
import { brandFont } from "../lib/fonts";
import { CartDrawer } from "../components/cart/CartDrawer";
import { CompareDock } from "../components/compare/CompareDock";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND_CONFIG.siteUrl),
  title: {
    default: "رایا جور | فروشگاه تخصصی سخت‌افزار و لوازم دیجیتال",
    template: "%s | رایا جور",
  },
  description: BRAND_CONFIG.description,
  applicationName: BRAND_CONFIG.nameFa,
  keywords: [
    "رایا جور",
    "فروشگاه سخت افزار",
    "مانیتور",
    "هارد و SSD",
    "رم کامپیوتر",
    "پرینتر",
    "قطعات کامپیوتر",
    "قیمت تومانی",
  ],
  icons: {
    icon: BRAND_CONFIG.logo.src,
    apple: BRAND_CONFIG.logo.src,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "رایا جور",
    url: "/",
    title: `${BRAND_CONFIG.nameFa} | ${BRAND_CONFIG.tagline}`,
    description: BRAND_CONFIG.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_CONFIG.nameFa} | ${BRAND_CONFIG.tagline}`,
    description: BRAND_CONFIG.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#F8FAFC",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const categories = await getCategories();

  return (
    <html lang="fa" dir="rtl" className={brandFont.variable}>
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-ink antialiased">
        <SiteHeader categories={categories} />
        <main className="flex-1">{children}</main>
        <SiteFooter categories={categories} />
        <CompareDock />
        <CartDrawer />
      </body>
    </html>
  );
}
