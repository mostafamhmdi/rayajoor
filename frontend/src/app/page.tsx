import type { Metadata } from "next";

import { AdvisorBanner } from "../components/home/AdvisorBanner";
import { CategoryGrid } from "../components/home/CategoryGrid";
import { EditorialShowcase } from "../components/home/EditorialShowcase";
import { FeaturedProductsShelf } from "../components/home/FeaturedProductsShelf";
import { HeroBento } from "../components/home/HeroBento";
import { TrustPillars } from "../components/home/TrustPillars";
import { JsonLd } from "../components/seo/JsonLd";
import { BRAND_CONFIG } from "../config/brand";
import {
  getBestOfList,
  getBlogPosts,
  getCategories,
  getFeaturedProducts,
} from "../lib/api";
import { buildOrganizationSchema, buildWebSiteSchema } from "../lib/seo";
import type {
  BestOfSummary,
  BlogPostSummary,
  Category,
  PaginatedBlogPosts,
  ProductCard,
} from "../lib/types";

export const metadata: Metadata = {
  title: {
    absolute: `${BRAND_CONFIG.nameFa} | ${BRAND_CONFIG.tagline}`,
  },
  description: BRAND_CONFIG.description,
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
};

export const revalidate = 0;

export default async function HomePage() {
  const [categoriesResult, productsResult, bestOfResult, postsResult] =
    await Promise.allSettled([
      getCategories(),
      getFeaturedProducts(24),
      getBestOfList(),
      getBlogPosts({ page: 1, page_size: 3 }),
    ]);

  const categories: Category[] =
    categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
  const products: ProductCard[] =
    productsResult.status === "fulfilled" ? productsResult.value : [];
  const bestOf: BestOfSummary[] =
    bestOfResult.status === "fulfilled" ? bestOfResult.value : [];
  const postsResponse: PaginatedBlogPosts =
    postsResult.status === "fulfilled"
      ? postsResult.value
      : { items: [], total: 0, page: 1, page_size: 3, total_pages: 0 };
  const posts: BlogPostSummary[] = postsResponse.items ?? [];

  const spotlightProduct =
    products.find((product) => product.is_featured && product.has_stock) ??
    products.find((product) => product.has_stock) ??
    products[0] ??
    null;

  return (
    <div className="relative overflow-hidden pb-4">
      <JsonLd data={buildOrganizationSchema()} />
      <JsonLd data={buildWebSiteSchema()} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(70%_60%_at_78%_0%,rgba(37,99,235,0.08)_0%,rgba(6,182,212,0.05)_38%,rgba(248,250,252,0)_100%)]"
      />

      <HeroBento spotlightProduct={spotlightProduct} showcaseProducts={products} />

      <div className="mt-16 sm:mt-20 lg:mt-24">
        <CategoryGrid categories={categories} />
      </div>

      <div className="mt-16 sm:mt-20 lg:mt-24">
        <FeaturedProductsShelf products={products} categories={categories} />
      </div>

      <div className="mt-16 sm:mt-20 lg:mt-24">
        <AdvisorBanner />
      </div>

      <div className="mt-16 sm:mt-20 lg:mt-24">
        <EditorialShowcase bestOf={bestOf} posts={posts} />
      </div>

      <div className="mt-16 sm:mt-20 lg:mt-24">
        <TrustPillars />
      </div>
    </div>
  );
}
