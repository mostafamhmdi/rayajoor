/**
 * Single source of truth for Raya Joor brand identity, navigation and trust copy.
 * Swap the logo by editing `logo.src` here or replacing `public/brand/logo.jpeg`.
 */

export type TrustIconKey = "shield" | "advisor" | "shipping" | "compare";

export interface BrandNavItem {
  label: string;
  href: string;
}

export interface BrandConfig {
  siteUrl: string;
  nameFa: string;
  nameEn: string;
  tagline: string;
  description: string;
  supportPhone: string;
  supportPhoneHref: string;
  workingHours: string;
  logo: {
    src: string;
    alt: string;
    blendOnLight: boolean;
  };
  navigation: BrandNavItem[];
  smartTools: BrandNavItem[];
  trustGuarantees: Array<{
    icon: TrustIconKey;
    title: string;
    description: string;
  }>;
}

export const BRAND_CONFIG: BrandConfig = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  ),
  nameFa: "رایا جور",
  nameEn: "Raya Joor",
  tagline: "فروشگاه تخصصی سخت‌افزار و لوازم دیجیتال",
  description:
    "رایا جور فروشگاه تخصصی سخت‌افزار، مانیتور و قطعات کامپیوتر است؛ با قیمت شفاف تومانی، تضمین اصالت کالا و گارانتی معتبر، ارسال سریع سراسری و ابزارهای هوشمند انتخاب و مقایسه.",
  supportPhone: "۰۲۱-۹۱۰۰۲۲۳۳",
  supportPhoneHref: "tel:+982191002233",
  workingHours: "شنبه تا پنجشنبه، ۹ تا ۱۸",
  logo: {
    src: "/brand/logo.jpeg",
    alt: "لوگوی رایا جور",
    blendOnLight: true,
  },
  navigation: [
    { label: "فروشگاه", href: "/products" },
    { label: "مشاور خرید", href: "/advisor" },
    { label: "بهترین‌ها", href: "/best" },
    { label: "مجله", href: "/blog" },
  ],
  smartTools: [
    { label: "مشاور هوشمند خرید", href: "/advisor" },
    { label: "مقایسه دو به دو قطعات", href: "/compare" },
    { label: "راهنمای بهترین انتخاب‌ها", href: "/best" },
    { label: "مجله سخت‌افزار", href: "/blog" },
  ],
  trustGuarantees: [
    {
      icon: "shield",
      title: "تضمین اصالت و گارانتی",
      description:
        "کالای اصل با گارانتی معتبر و شفاف؛ مشخصات هر واریانت پیش از خرید کاملاً روشن است.",
    },
    {
      icon: "advisor",
      title: "مشاوره پیش از خرید",
      description:
        "اگر بین گزینه‌ها مردد هستید، مشاور هوشمند رایا جور بر اساس کاربرد و بودجه شما انتخاب می‌کند.",
    },
    {
      icon: "shipping",
      title: "ارسال ایمن تجهیزات حساس",
      description:
        "بسته‌بندی چندلایه و ارسال مطمئن برای مانیتور، حافظه، رم و قطعات حساس کامپیوتری.",
    },
    {
      icon: "compare",
      title: "مقایسه شفاف مشخصات",
      description:
        "مشخصات فنی و قیمت لحظه‌ای تومانی را کنار هم بگذارید و فقط بر اساس تفاوت‌های واقعی تصمیم بگیرید.",
    },
  ],
};
