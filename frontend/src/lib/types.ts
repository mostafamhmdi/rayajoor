/**
 * Frontend TypeScript contracts aligned with the Raya Joor Phase-3 Pydantic
 * schemas (`apps/catalog/schemas.py`, `apps/commerce/schemas.py` and
 * `apps/editorial/schemas.py`).
 */

export interface KeySpec {
  name: string;
  value: string;
  unit: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon_name: string;
  product_count: number;
  /** Optional forward-compatible SEO payload when exposed by the backend. */
  seo?: SEOSchema;
}

export interface CategoryBrief {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon_name: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  description: string;
  logo_url: string | null;
  product_count: number;
}

export interface BrandBrief {
  id: number;
  name: string;
  slug: string;
  description: string;
  logo_url: string | null;
}

export interface ProductCard {
  id: number;
  slug: string;
  title: string;
  english_title: string;
  short_description: string;
  category_slug: string;
  category_name: string;
  brand_slug: string;
  brand_name: string;
  min_price_toman: number;
  has_stock: boolean;
  is_featured: boolean;
  usage_tags: string[];
  primary_image_url: string | null;
  key_specs: KeySpec[];
  /** Optional forward-compatible fields used for discount badges when present. */
  compare_at_price_toman?: number | null;
  discount_percent?: number | null;
}

export type SearchEngine = "meilisearch" | "postgres_fallback";

export interface SearchResponse {
  items: ProductCard[];
  total: number;
  page: number;
  page_size: number;
  facets: Record<string, Record<string, number>>;
  engine: SearchEngine;
}

/* -------------------------------------------------------------------------- */
/* Catalog filters                                                            */
/* -------------------------------------------------------------------------- */

export interface FacetValue {
  value: string;
  label: string;
  count: number;
}

export interface BrandFacet {
  id: number;
  name: string;
  slug: string;
  product_count: number;
}

export interface SpecAttributeFilter {
  id: number;
  name: string;
  slug: string;
  unit: string;
  data_type: string;
  is_filterable: boolean;
  is_comparable: boolean;
  is_key_spec: boolean;
  display_order: number;
  values: FacetValue[];
}

export interface FiltersResponse {
  category_slug: string | null;
  category_name: string | null;
  brands: BrandFacet[];
  min_price_toman: number;
  max_price_toman: number;
  attributes: SpecAttributeFilter[];
}

/* -------------------------------------------------------------------------- */
/* Product detail                                                             */
/* -------------------------------------------------------------------------- */

export interface SEOSchema {
  meta_title: string;
  meta_description: string;
  canonical_url: string;
  og_image_url: string | null;
  noindex: boolean;
}

export interface ProductImage {
  id: number;
  url: string;
  alt_text: string;
  is_primary: boolean;
  display_order: number;
}

export type AvailabilityStatus = "in_stock" | "out_of_stock" | "call_for_price" | string;

export interface ProductVariant {
  id: number;
  title: string;
  sku: string;
  attributes_json: Record<string, unknown>;
  price_toman: number;
  compare_at_price_toman: number | null;
  discount_percent: number | null;
  stock_quantity: number;
  availability_status: AvailabilityStatus;
  is_default: boolean;
  is_active: boolean;
}

export interface SpecValue {
  attribute_id: number;
  attribute_name: string;
  slug: string;
  unit: string;
  data_type: string;
  value: string;
  is_key_spec: boolean;
  is_filterable: boolean;
}

export interface SpecGroup {
  id: number;
  name: string;
  display_order: number;
  attributes: SpecValue[];
}

export interface ProductDetail extends ProductCard {
  description_markdown: string;
  images: ProductImage[];
  variants: ProductVariant[];
  spec_groups: SpecGroup[];
  category: CategoryBrief;
  brand: BrandBrief;
  seo: SEOSchema;
  related_products: ProductCard[];
  created_at: string | null;
  updated_at: string | null;
}

/* -------------------------------------------------------------------------- */
/* Commerce (cart)                                                            */
/* -------------------------------------------------------------------------- */

export interface CartItem {
  item_id: number;
  variant_id: number;
  product_id: number;
  product_slug: string;
  product_title: string;
  variant_title: string;
  image_url: string | null;
  unit_price_toman: number;
  compare_at_price_toman: number | null;
  quantity: number;
  line_total_toman: number;
  stock_quantity: number;
  availability_status: AvailabilityStatus;
}

export interface Cart {
  session_key: string;
  items: CartItem[];
  items_count: number;
  subtotal_toman: number;
}

export interface TestCheckoutRequest {
  customer_name: string;
  customer_phone: string;
  shipping_address_text: string;
  postal_code?: string;
  notes?: string;
}

export interface OrderItemSnapshot {
  id: number;
  product_slug: string | null;
  product_title_snapshot: string;
  variant_title_snapshot: string;
  unit_price_toman: number;
  quantity: number;
  line_total_toman: number;
}

export interface PaymentTransaction {
  id: number;
  gateway: string;
  status: string;
  amount_toman: number;
  authority_ref: string;
  ref_id: string;
  created_at: string | null;
}

export interface TestCheckoutResponse {
  session_key: string;
  order_number: string;
  status: string;
  is_test_order: boolean;
  customer_name: string;
  customer_phone: string;
  shipping_address_text: string;
  postal_code: string;
  notes: string;
  subtotal_toman: number;
  shipping_toman: number;
  total_toman: number;
  items: OrderItemSnapshot[];
  transaction: PaymentTransaction;
  message: string;
  created_at: string | null;
}

/* -------------------------------------------------------------------------- */
/* Sitemap data                                                               */
/* -------------------------------------------------------------------------- */

export interface SitemapEntry {
  slug: string;
  updated_at: string;
}

export interface SitemapData {
  categories: SitemapEntry[];
  products: SitemapEntry[];
  best_of_landings: SitemapEntry[];
  blog_posts: SitemapEntry[];
}

/* -------------------------------------------------------------------------- */
/* Editorial                                                                  */
/* -------------------------------------------------------------------------- */

export interface BestOfSummary {
  id: number;
  title: string;
  slug: string;
  hero_subtitle: string;
  cover_image_url: string | null;
  category_slug: string | null;
  category_name: string | null;
  item_count: number;
  published_at: string | null;
  updated_at: string | null;
}

export interface BlogCategoryBrief {
  id: number;
  name: string;
  slug: string;
}

export interface BlogPostSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover_image_url: string | null;
  reading_time_minutes: number;
  category: BlogCategoryBrief;
  author_name: string | null;
  published_at: string | null;
  updated_at: string | null;
}

export interface PaginatedBlogPosts {
  items: BlogPostSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface BestOfItemProduct {
  id: number;
  slug: string;
  title: string;
  english_title: string;
  short_description: string;
  brand_name: string;
  brand_slug: string;
  category_name: string;
  category_slug: string;
  image_url: string | null;
  price_toman: number;
  compare_at_price_toman: number | null;
  availability_status: AvailabilityStatus;
  has_stock: boolean;
  variant_id: number | null;
  variant_title: string;
  min_price_toman: number;
  is_featured: boolean;
}

export interface BestOfItem {
  rank: number;
  badge_label: string;
  pros: string[];
  cons: string[];
  editor_verdict: string;
  product: BestOfItemProduct;
}

export interface BestOfLandingDetail {
  id: number;
  title: string;
  slug: string;
  hero_subtitle: string;
  cover_image_url: string | null;
  category_slug: string | null;
  category_name: string | null;
  intro_markdown: string;
  buying_guide_markdown: string;
  faq: FAQItem[];
  seo: SEOSchema;
  items: BestOfItem[];
  published_at: string | null;
  updated_at: string | null;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  post_count: number;
}

export interface BlogPostDetail {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  body_markdown: string;
  cover_image_url: string | null;
  reading_time_minutes: number;
  category: BlogCategoryBrief;
  author_name: string | null;
  faq: FAQItem[];
  seo: SEOSchema;
  related_products: ProductCard[];
  published_at: string | null;
  updated_at: string | null;
}

/* -------------------------------------------------------------------------- */
/* Compare                                                                    */
/* -------------------------------------------------------------------------- */

export interface CompareProduct {
  id: number;
  slug: string;
  title: string;
  english_title: string;
  short_description: string;
  category_slug: string;
  category_name: string;
  brand_slug: string;
  brand_name: string;
  min_price_toman: number;
  has_stock: boolean;
  is_featured: boolean;
  usage_tags: string[];
  primary_image_url: string | null;
  key_specs: KeySpec[];
  default_variant_id: number | null;
  default_variant_title: string;
  price_toman: number;
  compare_at_price_toman: number | null;
  availability_status: AvailabilityStatus;
  stock_quantity: number;
}

export interface CompareRow {
  attribute_name: string;
  unit: string;
  values: string[];
  has_difference: boolean;
}

export interface CompareGroup {
  group_name: string;
  rows: CompareRow[];
}

export interface CompareResponse {
  products: CompareProduct[];
  spec_groups: CompareGroup[];
}

/* -------------------------------------------------------------------------- */
/* Buying advisor                                                             */
/* -------------------------------------------------------------------------- */

export interface AdvisorUsageOption {
  key: string;
  label: string;
  icon: string;
}

export interface AdvisorBudgetPreset {
  label: string;
  min_toman: number;
  max_toman: number | null;
}

export interface AdvisorCategoryOption {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon_name: string;
  product_count: number;
  budget_presets: AdvisorBudgetPreset[];
}

export interface AdvisorOptions {
  categories: AdvisorCategoryOption[];
  usages: AdvisorUsageOption[];
}

export interface AdvisorRequest {
  category_slug: string;
  usage_tag: string;
  min_budget_toman?: number | null;
  max_budget_toman?: number | null;
  limit?: number;
}

export interface AdvisorMatch {
  product: ProductCard;
  recommended_variant: ProductVariant | null;
  variant_id: number | null;
  variant_title: string;
  price_toman: number;
  availability_status: AvailabilityStatus;
  match_score: number;
  match_reasons: string[];
}

export interface AdvisorRecommendResponse {
  category_slug: string;
  category_name: string;
  usage_tag: string;
  usage_label: string;
  min_budget_toman: number | null;
  max_budget_toman: number | null;
  total_candidates: number;
  results: AdvisorMatch[];
}
