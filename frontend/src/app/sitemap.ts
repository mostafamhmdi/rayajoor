import type { MetadataRoute } from "next";

import { BRAND_CONFIG } from "../config/brand";
import { getSitemapData } from "../lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = BRAND_CONFIG.siteUrl;
  const data = await getSitemapData();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/products`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/advisor`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/best`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/blog`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = (data.categories ?? []).map((entry) => ({
    url: `${siteUrl}/category/${entry.slug}`,
    lastModified: entry.updated_at || undefined,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = (data.products ?? []).map((entry) => ({
    url: `${siteUrl}/products/${entry.slug}`,
    lastModified: entry.updated_at || undefined,
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const bestOfRoutes: MetadataRoute.Sitemap = (data.best_of_landings ?? []).map((entry) => ({
    url: `${siteUrl}/best/${entry.slug}`,
    lastModified: entry.updated_at || undefined,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const blogRoutes: MetadataRoute.Sitemap = (data.blog_posts ?? []).map((entry) => ({
    url: `${siteUrl}/blog/${entry.slug}`,
    lastModified: entry.updated_at || undefined,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...productRoutes,
    ...bestOfRoutes,
    ...blogRoutes,
  ];
}
