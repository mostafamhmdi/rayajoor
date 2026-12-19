import type { Metadata } from "next";

import { CompareWorkspace } from "../../components/compare/CompareWorkspace";

export const metadata: Metadata = {
  title: "مقایسه محصولات",
  description:
    "مقایسه دقیق و کنار به کنار مشخصات فنی، قیمت لحظه‌ای و موجودی محصولات سخت‌افزاری در فروشگاه رایا جور.",
  alternates: {
    canonical: "/compare",
  },
  robots: {
    index: false,
    follow: true,
  },
};

interface ComparePageProps {
  searchParams: Promise<{
    slugs?: string | string[];
  }>;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const resolved = await searchParams;
  const rawSlugs = Array.isArray(resolved.slugs)
    ? resolved.slugs.join(",")
    : resolved.slugs ?? "";
  const initialSlugs = rawSlugs
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, 4);

  return <CompareWorkspace initialSlugs={initialSlugs} />;
}
