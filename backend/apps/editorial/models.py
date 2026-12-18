from django.conf import settings
from django.db import models

from apps.core.models import SEOMixin, TimeStampedModel


class BestOfLanding(TimeStampedModel, SEOMixin):
    title = models.CharField("عنوان", max_length=255)
    slug = models.SlugField("نامک", max_length=255, unique=True, allow_unicode=True)
    category = models.ForeignKey(
        "catalog.Category",
        verbose_name="دسته‌بندی",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="best_of_landings",
    )
    hero_subtitle = models.CharField("زیرعنوان هیرو", max_length=255, blank=True)
    cover_image = models.ImageField(
        "تصویر کاور",
        upload_to="best-of/",
        blank=True,
        null=True,
    )
    intro_markdown = models.TextField("مقدمه (Markdown)", blank=True)
    buying_guide_markdown = models.TextField("راهنمای خرید (Markdown)", blank=True)
    faq_json = models.JSONField(
        "پرسش‌های متداول",
        default=list,
        blank=True,
        help_text='فهرست JSON از آیتم‌های {"question": "...", "answer": "..."}',
    )
    is_published = models.BooleanField("منتشرشده", default=False)
    published_at = models.DateTimeField("تاریخ انتشار", null=True, blank=True)

    class Meta:
        verbose_name = "صفحه بهترین‌ها"
        verbose_name_plural = "صفحه‌های بهترین‌ها"
        ordering = ["-published_at", "-created_at"]

    def __str__(self) -> str:
        return self.title


class BestOfItem(models.Model):
    landing = models.ForeignKey(
        BestOfLanding,
        verbose_name="صفحه بهترین‌ها",
        on_delete=models.CASCADE,
        related_name="items",
    )
    product = models.ForeignKey(
        "catalog.Product",
        verbose_name="محصول",
        on_delete=models.CASCADE,
        related_name="best_of_items",
    )
    variant = models.ForeignKey(
        "catalog.ProductVariant",
        verbose_name="واریانت",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="best_of_items",
    )
    rank = models.PositiveSmallIntegerField("رتبه")
    badge_label = models.CharField(
        "برچسب نشان",
        max_length=80,
        blank=True,
        help_text="نمونه: بهترین انتخاب کلی",
    )
    pros_json = models.JSONField("مزایا", default=list, blank=True)
    cons_json = models.JSONField("معایب", default=list, blank=True)
    editor_verdict = models.TextField("نظر سردبیر", blank=True)

    class Meta:
        verbose_name = "آیتم بهترین‌ها"
        verbose_name_plural = "آیتم‌های بهترین‌ها"
        ordering = ["rank", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["landing", "product"],
                name="unique_best_of_product_per_landing",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.landing.title} — رتبه {self.rank}: {self.product.title}"


class BlogCategory(TimeStampedModel, SEOMixin):
    name = models.CharField("نام دسته‌بندی", max_length=120)
    slug = models.SlugField("نامک", max_length=140, unique=True, allow_unicode=True)
    description = models.TextField("توضیحات", blank=True)

    class Meta:
        verbose_name = "دسته‌بندی بلاگ"
        verbose_name_plural = "دسته‌بندی‌های بلاگ"
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class BlogPost(TimeStampedModel, SEOMixin):
    title = models.CharField("عنوان", max_length=255)
    slug = models.SlugField("نامک", max_length=255, unique=True, allow_unicode=True)
    category = models.ForeignKey(
        BlogCategory,
        verbose_name="دسته‌بندی",
        on_delete=models.PROTECT,
        related_name="posts",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="نویسنده",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="blog_posts",
    )
    excerpt = models.TextField("خلاصه", blank=True)
    body_markdown = models.TextField("متن کامل (Markdown)", blank=True)
    cover_image = models.ImageField(
        "تصویر کاور",
        upload_to="blog/",
        blank=True,
        null=True,
    )
    reading_time_minutes = models.PositiveSmallIntegerField("زمان مطالعه (دقیقه)", default=5)
    related_products = models.ManyToManyField(
        "catalog.Product",
        verbose_name="محصولات مرتبط",
        blank=True,
        related_name="blog_posts",
    )
    faq_json = models.JSONField(
        "پرسش‌های متداول",
        default=list,
        blank=True,
        help_text='فهرست JSON از آیتم‌های {"question": "...", "answer": "..."}',
    )
    is_published = models.BooleanField("منتشرشده", default=False)
    published_at = models.DateTimeField("تاریخ انتشار", null=True, blank=True)

    class Meta:
        verbose_name = "نوشته بلاگ"
        verbose_name_plural = "نوشته‌های بلاگ"
        ordering = ["-published_at", "-created_at"]

    def __str__(self) -> str:
        return self.title
