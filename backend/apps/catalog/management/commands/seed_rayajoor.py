"""Idempotent Persian seed command for Raya Joor (Phase 2).

Creates a dev superuser, taxonomy, 18 hardware products with variants and spec
values, generated placeholder images, Best-Of landings and blog content.
Safe to run multiple times: records are updated in place, never duplicated.
"""

from __future__ import annotations

from datetime import UTC, datetime

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.catalog.models import (
    Brand,
    Category,
    Product,
    ProductImage,
    ProductSpecValue,
    ProductVariant,
    SpecAttribute,
    SpecGroup,
    sync_product_pricing,
)
from apps.core.models import User
from apps.editorial.models import BestOfItem, BestOfLanding, BlogCategory, BlogPost

from ._editorial_blog import BLOG_CATEGORIES, BLOG_POSTS
from ._editorial_landings import BEST_OF_LANDINGS
from ._image_factory import generate_cover_image, generate_product_image
from ._products_monitors import PRODUCTS_MONITORS
from ._products_ram_printers import PRODUCTS_PRINTERS, PRODUCTS_RAM
from ._products_storage import PRODUCTS_STORAGE
from ._taxonomy_data import BRANDS, CATEGORIES, SPEC_GROUPS

PRODUCTS = [
    *PRODUCTS_MONITORS,
    *PRODUCTS_STORAGE,
    *PRODUCTS_RAM,
    *PRODUCTS_PRINTERS,
]

ADMIN_USERNAME = "admin"
ADMIN_EMAIL = "admin@rayajoor.ir"
ADMIN_PASSWORD = "admin1234"

ACCENTS = {
    "monitors": "#2563EB",
    "storage": "#06B6D4",
    "ram": "#F97316",
    "printers": "#10B981",
}

SECONDARY_ACCENTS = {
    "monitors": "#06B6D4",
    "storage": "#10B981",
    "ram": "#2563EB",
    "printers": "#F97316",
}

LANDING_DATES = {
    "best-monitor-for-programming": datetime(2026, 1, 5, 9, 0, tzinfo=UTC),
    "best-ssd-for-upgrade": datetime(2026, 1, 12, 9, 0, tzinfo=UTC),
    "best-office-laser-printer": datetime(2026, 1, 19, 9, 0, tzinfo=UTC),
}

BLOG_DATES = {
    "how-to-choose-ssd-nvme-sata": datetime(2026, 1, 8, 9, 0, tzinfo=UTC),
    "monitor-panel-types-guide": datetime(2026, 1, 15, 9, 0, tzinfo=UTC),
    "office-printer-buying-guide": datetime(2026, 1, 22, 9, 0, tzinfo=UTC),
}

BLOG_ACCENTS = ["#2563EB", "#06B6D4", "#F97316"]


class Command(BaseCommand):
    help = (
        "Seeds Raya Joor with idempotent Persian demo catalog, editorial content, "
        "generated placeholder images and a default dev admin user."
    )

    @transaction.atomic
    def handle(self, *args, **options) -> None:
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding Raya Joor..."))

        self.admin_user, self.admin_created = self._seed_admin()
        self._seed_taxonomy()
        self._seed_products()
        self._seed_editorial()
        self._print_summary()

    # ------------------------------------------------------------------
    # Admin user
    # ------------------------------------------------------------------
    def _seed_admin(self) -> tuple[User, bool]:
        user, created = User.objects.get_or_create(
            username=ADMIN_USERNAME,
            defaults={
                "email": ADMIN_EMAIL,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
            },
        )
        update_fields: list[str] = []
        if created:
            user.set_password(ADMIN_PASSWORD)
            update_fields.append("password")
        for field, value in (
            ("is_staff", True),
            ("is_superuser", True),
            ("is_active", True),
        ):
            if getattr(user, field) != value:
                setattr(user, field, value)
                update_fields.append(field)
        if update_fields:
            user.save(update_fields=update_fields)
        self.stdout.write(
            f"  Admin user '{ADMIN_USERNAME}': "
            + ("created." if created else "already existed (password unchanged).")
        )
        return user, created

    # ------------------------------------------------------------------
    # Taxonomy
    # ------------------------------------------------------------------
    def _seed_taxonomy(self) -> None:
        self.categories: dict[str, Category] = {}
        for data in CATEGORIES:
            defaults = {key: value for key, value in data.items() if key != "slug"}
            defaults["is_active"] = True
            category, _ = Category.objects.update_or_create(
                slug=data["slug"],
                defaults=defaults,
            )
            self.categories[data["slug"]] = category

        self.brands: dict[str, Brand] = {}
        for data in BRANDS:
            defaults = {key: value for key, value in data.items() if key != "slug"}
            defaults["is_active"] = True
            brand, _ = Brand.objects.update_or_create(
                slug=data["slug"],
                defaults=defaults,
            )
            self.brands[data["name"]] = brand

        self.attributes: dict[str, dict[str, SpecAttribute]] = {}
        for group_data in SPEC_GROUPS:
            category = self.categories[group_data["category"]]
            group, _ = SpecGroup.objects.update_or_create(
                category=category,
                name=group_data["name"],
                defaults={"display_order": group_data["display_order"]},
            )
            attribute_map: dict[str, SpecAttribute] = {}
            for attr_data in group_data["attributes"]:
                defaults = {
                    key: value for key, value in attr_data.items() if key != "slug"
                }
                attribute, _ = SpecAttribute.objects.update_or_create(
                    group=group,
                    slug=attr_data["slug"],
                    defaults=defaults,
                )
                attribute_map[attr_data["slug"]] = attribute
            self.attributes[group_data["category"]] = attribute_map

        self.stdout.write(
            f"  Taxonomy: {len(self.categories)} categories, "
            f"{len(self.brands)} brands, {len(SPEC_GROUPS)} spec groups."
        )

    # ------------------------------------------------------------------
    # Products, variants, specs, images
    # ------------------------------------------------------------------
    def _seed_products(self) -> None:
        self.products_by_slug: dict[str, Product] = {}
        variant_count = 0
        image_count = 0

        for data in PRODUCTS:
            category = self.categories[data["category"]]
            brand = self.brands[data["brand"]]

            product, _ = Product.objects.update_or_create(
                slug=data["slug"],
                defaults={
                    "title": data["title"],
                    "english_title": data["english_title"],
                    "sku_prefix": data["sku_prefix"],
                    "category": category,
                    "brand": brand,
                    "short_description": data["short_description"],
                    "description_markdown": data["description_markdown"],
                    "usage_tags": data["usage_tags"],
                    "is_featured": data.get("is_featured", False),
                    "is_active": True,
                    "meta_title": data["meta_title"],
                    "meta_description": data["meta_description"],
                },
            )

            for variant_data in data["variants"]:
                ProductVariant.objects.update_or_create(
                    sku=variant_data["sku"],
                    defaults={
                        "product": product,
                        "title": variant_data["title"],
                        "attributes_json": variant_data["attributes_json"],
                        "price_toman": variant_data["price_toman"],
                        "compare_at_price_toman": variant_data[
                            "compare_at_price_toman"
                        ],
                        "stock_quantity": variant_data["stock_quantity"],
                        "availability_status": variant_data["availability_status"],
                        "is_default": variant_data["is_default"],
                        "is_active": True,
                    },
                )
                variant_count += 1

            attribute_map = self.attributes[data["category"]]
            for attr_slug, value in data["specs"].items():
                attribute = attribute_map[attr_slug]
                if attribute.data_type == SpecAttribute.DataType.NUMBER:
                    defaults = {
                        "value_number": float(value),
                        "value_text": "",
                        "value_bool": None,
                    }
                elif attribute.data_type == SpecAttribute.DataType.BOOLEAN:
                    defaults = {
                        "value_bool": bool(value),
                        "value_text": "",
                        "value_number": None,
                    }
                else:
                    defaults = {
                        "value_text": str(value),
                        "value_number": None,
                        "value_bool": None,
                    }
                ProductSpecValue.objects.update_or_create(
                    product=product,
                    attribute=attribute,
                    defaults=defaults,
                )

            main_image = generate_product_image(
                f"products/{data['slug']}-main.png",
                brand=brand.name,
                title=data["english_title"],
                chips=data["image_chips"],
                category_slug=data["category"],
                accent=ACCENTS.get(data["category"]),
                kicker="RAYA JOOR SELECT",
            )
            ProductImage.objects.update_or_create(
                product=product,
                display_order=0,
                defaults={
                    "image": main_image,
                    "alt_text": f"{data['title']} - تصویر اصلی",
                    "is_primary": True,
                },
            )

            gallery_image = generate_product_image(
                f"products/{data['slug']}-gallery.png",
                brand=brand.name,
                title=data["english_title"],
                chips=["Original Box", "Official Warranty", "Ready to Ship"],
                category_slug=data["category"],
                accent=SECONDARY_ACCENTS.get(data["category"]),
                kicker="WHAT'S IN THE BOX",
            )
            ProductImage.objects.update_or_create(
                product=product,
                display_order=1,
                defaults={
                    "image": gallery_image,
                    "alt_text": f"{data['title']} - تصویر تکمیلی",
                    "is_primary": False,
                },
            )
            image_count += 2

            sync_product_pricing(product.pk)
            self.products_by_slug[data["slug"]] = product

        self.stdout.write(
            f"  Catalog: {len(self.products_by_slug)} products, "
            f"{variant_count} variants, {image_count} generated product images."
        )

    # ------------------------------------------------------------------
    # Editorial content
    # ------------------------------------------------------------------
    def _seed_editorial(self) -> None:
        self._seed_landings()
        self._seed_blog()

    def _seed_landings(self) -> None:
        item_count = 0
        for data in BEST_OF_LANDINGS:
            category = self.categories.get(data["category"])
            accent = ACCENTS.get(data["category"])

            cover_image = generate_cover_image(
                f"best-of/{data['slug']}.png",
                kicker=data["cover_kicker"],
                title=data["cover_title"],
                subtitle=data["cover_subtitle"],
                category_slug=data["category"],
                accent=accent,
            )
            og_image = generate_cover_image(
                f"seo/best-of-{data['slug']}.png",
                kicker="RAYA JOOR BEST OF",
                title=data["cover_title"],
                subtitle=data["cover_subtitle"],
                category_slug=data["category"],
                accent=accent,
            )

            landing, _ = BestOfLanding.objects.update_or_create(
                slug=data["slug"],
                defaults={
                    "title": data["title"],
                    "category": category,
                    "hero_subtitle": data["hero_subtitle"],
                    "cover_image": cover_image,
                    "intro_markdown": data["intro_markdown"],
                    "buying_guide_markdown": data["buying_guide_markdown"],
                    "faq_json": data["faqs"],
                    "is_published": True,
                    "published_at": LANDING_DATES[data["slug"]],
                    "meta_title": data["meta_title"],
                    "meta_description": data["meta_description"],
                    "og_image": og_image,
                },
            )

            for item in data["items"]:
                product = self.products_by_slug[item["product"]]
                variant = (
                    product.variants.filter(is_active=True, is_default=True).first()
                    or product.variants.filter(is_active=True).first()
                )
                BestOfItem.objects.update_or_create(
                    landing=landing,
                    product=product,
                    defaults={
                        "variant": variant,
                        "rank": item["rank"],
                        "badge_label": item["badge_label"],
                        "pros_json": item["pros"],
                        "cons_json": item["cons"],
                        "editor_verdict": item["editor_verdict"],
                    },
                )
                item_count += 1

        self.stdout.write(
            f"  Editorial: {len(BEST_OF_LANDINGS)} Best-Of landings, "
            f"{item_count} ranked items."
        )

    def _seed_blog(self) -> None:
        blog_categories: dict[str, BlogCategory] = {}
        for data in BLOG_CATEGORIES:
            defaults = {key: value for key, value in data.items() if key != "slug"}
            blog_category, _ = BlogCategory.objects.update_or_create(
                slug=data["slug"],
                defaults=defaults,
            )
            blog_categories[data["slug"]] = blog_category

        for index, data in enumerate(BLOG_POSTS):
            category = blog_categories[data["category"]]
            accent = BLOG_ACCENTS[index % len(BLOG_ACCENTS)]

            cover_image = generate_cover_image(
                f"blog/{data['slug']}.png",
                kicker=data["cover_kicker"],
                title=data["cover_title"],
                subtitle=data["cover_subtitle"],
                accent=accent,
            )
            og_image = generate_cover_image(
                f"seo/blog-{data['slug']}.png",
                kicker="RAYA JOOR MAGAZINE",
                title=data["cover_title"],
                subtitle=data["cover_subtitle"],
                accent=accent,
            )

            post, _ = BlogPost.objects.update_or_create(
                slug=data["slug"],
                defaults={
                    "title": data["title"],
                    "category": category,
                    "author": self.admin_user,
                    "excerpt": data["excerpt"],
                    "body_markdown": data["body_markdown"],
                    "cover_image": cover_image,
                    "reading_time_minutes": data["reading_time_minutes"],
                    "faq_json": data["faqs"],
                    "is_published": True,
                    "published_at": BLOG_DATES[data["slug"]],
                    "meta_title": data["meta_title"],
                    "meta_description": data["meta_description"],
                    "og_image": og_image,
                },
            )
            post.related_products.set(
                [self.products_by_slug[slug] for slug in data["related_products"]]
            )

        self.stdout.write(
            f"  Editorial: {len(blog_categories)} blog categories, "
            f"{len(BLOG_POSTS)} blog posts."
        )

    # ------------------------------------------------------------------
    # Summary
    # ------------------------------------------------------------------
    def _print_summary(self) -> None:
        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("Raya Joor seed completed successfully."))
        self.stdout.write(
            f"  Totals -> Categories: {Category.objects.count()}, "
            f"Brands: {Brand.objects.count()}, "
            f"Products: {Product.objects.count()}, "
            f"Variants: {ProductVariant.objects.count()}, "
            f"Best-Of: {BestOfLanding.objects.count()}, "
            f"Blog posts: {BlogPost.objects.count()}"
        )
        self.stdout.write(self.style.MIGRATE_HEADING("Admin login:"))
        self.stdout.write(f"  URL: /admin/")
        self.stdout.write(f"  Username: {ADMIN_USERNAME}")
        self.stdout.write(f"  Email: {ADMIN_EMAIL}")
        self.stdout.write(
            f"  Password: {ADMIN_PASSWORD}"
            + ("" if self.admin_created else " (default password only applies on first creation)")
        )
