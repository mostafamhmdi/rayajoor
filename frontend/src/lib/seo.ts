/**
 * Schema.org JSON-LD builders and absolute URL helpers for Raya Joor.
 *
 * SEO price rule: Schema.org does not recognize Toman, so all offer prices are
 * emitted in ISO 4217 IRR (Rial) using `price_toman * 10`.
 */

import { BRAND_CONFIG } from "../config/brand";
import type {
  BestOfLandingDetail,
  BlogPostDetail,
  FAQItem,
  ProductDetail,
  ProductVariant,
  SEOSchema,
} from "./types";
import { resolveMediaUrl } from "./utils";

const SITE_URL = BRAND_CONFIG.siteUrl;
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const IN_STOCK = "https://schema.org/InStock";
const OUT_OF_STOCK = "https://schema.org/OutOfStock";

export function absoluteUrl(path: string): string {
  const raw = (path ?? "").trim();
  if (!raw) return SITE_URL;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${SITE_URL}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

export function resolveAbsoluteAssetUrl(url?: string | null): string | null {
  const resolved = resolveMediaUrl(url);
  if (!resolved) return null;
  if (/^(https?:)?\/\//i.test(resolved)) {
    return resolved.startsWith("//") ? `https:${resolved}` : resolved;
  }
  if (resolved.startsWith("data:") || resolved.startsWith("blob:")) {
    return resolved;
  }
  return absoluteUrl(resolved);
}

function toIrr(toman: number): number {
  const value = Number(toman);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 10);
}

function organizationReference() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: BRAND_CONFIG.nameFa,
    alternateName: BRAND_CONFIG.nameEn,
    url: SITE_URL,
  };
}

function publisherReference() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: BRAND_CONFIG.nameFa,
    alternateName: BRAND_CONFIG.nameEn,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl(BRAND_CONFIG.logo.src),
    },
  };
}

export function buildOrganizationSchema(): Record<string, unknown> {
  const phone = BRAND_CONFIG.supportPhoneHref.replace(/^tel:/i, "");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: BRAND_CONFIG.nameFa,
    alternateName: BRAND_CONFIG.nameEn,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl(BRAND_CONFIG.logo.src),
      caption: BRAND_CONFIG.logo.alt,
    },
    description: BRAND_CONFIG.description,
    telephone: phone,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: phone,
      contactType: "customer service",
      areaServed: "IR",
      availableLanguage: ["fa-IR", "fa"],
    },
  };
}

export function buildWebSiteSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: BRAND_CONFIG.nameFa,
    alternateName: BRAND_CONFIG.nameEn,
    description: BRAND_CONFIG.description,
    inLanguage: "fa-IR",
    publisher: { "@id": ORGANIZATION_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/products?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbSchema(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

function isVariantInStock(variant: ProductVariant | null | undefined): boolean {
  if (!variant) return false;
  return variant.availability_status === "in_stock" && (variant.stock_quantity ?? 0) > 0;
}

export function buildProductSchema(product: ProductDetail): Record<string, unknown> {
  const productUrl = absoluteUrl(`/products/${product.slug}`);

  const imageCandidates = [
    product.seo?.og_image_url,
    ...(product.images ?? [])
      .slice()
      .sort((a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) || (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((image) => image.url),
    product.primary_image_url,
  ];
  const images: string[] = [];
  for (const candidate of imageCandidates) {
    const resolved = resolveAbsoluteAssetUrl(candidate);
    if (resolved && !images.includes(resolved)) images.push(resolved);
  }
  if (images.length === 0) {
    images.push(absoluteUrl(BRAND_CONFIG.logo.src));
  }

  const allVariants = product.variants ?? [];
  const activeVariants = allVariants.filter((variant) => variant.is_active !== false);

  const defaultVariant =
    activeVariants.find((variant) => variant.is_default) ?? activeVariants[0] ?? null;
  const sku = defaultVariant?.sku?.trim() || product.slug;
  const brandName =
    product.brand?.name?.trim() || product.brand_name?.trim() || BRAND_CONFIG.nameFa;

  const description =
    product.seo?.meta_description?.trim() ||
    product.short_description?.trim() ||
    `${product.title} با قیمت شفاف تومانی، تضمین اصالت کالا و گارانتی معتبر در فروشگاه ${BRAND_CONFIG.nameFa}.`;

  let offers: Record<string, unknown>;

  if (activeVariants.length > 1) {
    const pricedVariants = activeVariants.filter((variant) => (variant.price_toman ?? 0) > 0);
    const pricePool = pricedVariants.length > 0 ? pricedVariants : activeVariants;
    const pricesToman = pricePool.map((variant) => Math.max(0, variant.price_toman ?? 0));
    const hasStock = activeVariants.some((variant) => isVariantInStock(variant));
    const availability = hasStock ? IN_STOCK : OUT_OF_STOCK;

    offers = {
      "@type": "AggregateOffer",
      url: productUrl,
      priceCurrency: "IRR",
      lowPrice: toIrr(Math.min(...pricesToman)),
      highPrice: toIrr(Math.max(...pricesToman)),
      offerCount: activeVariants.length,
      availability,
      seller: organizationReference(),
    };
  } else {
    const variant = activeVariants[0] ?? null;
    const priceToman =
      variant?.price_toman && variant.price_toman > 0
        ? variant.price_toman
        : product.min_price_toman ?? 0;
    const hasStock = variant
      ? isVariantInStock(variant)
      : allVariants.length === 0
        ? Boolean(product.has_stock)
        : false;
    offers = {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "IRR",
      price: toIrr(priceToman),
      availability: hasStock ? IN_STOCK : OUT_OF_STOCK,
      itemCondition: "https://schema.org/NewCondition",
      seller: organizationReference(),
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.title,
    ...(product.english_title ? { alternateName: product.english_title } : {}),
    description,
    sku,
    brand: {
      "@type": "Brand",
      name: brandName,
    },
    ...(product.category_name || product.category?.name
      ? { category: product.category?.name || product.category_name }
      : {}),
    image: images.length === 1 ? images[0] : images,
    url: productUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": productUrl,
    },
    offers,
  };
}

export function buildBestOfItemListSchema(
  landing: BestOfLandingDetail,
): Record<string, unknown> {
  const landingUrl = absoluteUrl(`/best/${landing.slug}`);
  const sortedItems = [...(landing.items ?? [])].sort((a, b) => a.rank - b.rank);
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${landingUrl}#itemlist`,
    name: landing.title,
    description: landing.hero_subtitle || landing.seo?.meta_description || landing.title,
    url: landingUrl,
    numberOfItems: sortedItems.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: sortedItems.map((item, index) => ({
      "@type": "ListItem",
      position: item.rank || index + 1,
      name: item.product?.title ?? "",
      url: absoluteUrl(`/products/${item.product?.slug ?? ""}`),
    })),
  };
}

export function buildFaqSchema(faqs: FAQItem[] | null | undefined): Record<string, unknown> | null {
  const items = (faqs ?? []).filter(
    (item) => item && item.question?.trim() && item.answer?.trim(),
  );
  if (items.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer.trim(),
      },
    })),
  };
}

export function buildArticleSchema(post: BlogPostDetail): Record<string, unknown> {
  const postUrl = absoluteUrl(`/blog/${post.slug}`);
  const ogImage = resolveAbsoluteAssetUrl(post.seo?.og_image_url || post.cover_image_url);
  const imageUrl = ogImage ?? absoluteUrl(BRAND_CONFIG.logo.src);
  const authorName = post.author_name?.trim();
  const dateModified = post.updated_at || post.published_at || undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${postUrl}#article`,
    headline: post.title,
    description: post.seo?.meta_description?.trim() || post.excerpt,
    image: [imageUrl],
    ...(post.published_at ? { datePublished: post.published_at } : {}),
    ...(dateModified ? { dateModified } : {}),
    author: authorName
      ? { "@type": "Person", name: authorName }
      : organizationReference(),
    publisher: publisherReference(),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": postUrl,
    },
    url: postUrl,
    inLanguage: "fa-IR",
    ...(post.category?.name ? { articleSection: post.category.name } : {}),
  };
}

export function buildSeoRobots(seo?: SEOSchema | null): { index: boolean; follow: boolean } | undefined {
  if (!seo?.noindex) return undefined;
  return { index: false, follow: true };
}
