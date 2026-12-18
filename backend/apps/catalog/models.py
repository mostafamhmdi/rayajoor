from django.db import models
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.core.models import SEOMixin, TimeStampedModel


class Category(TimeStampedModel, SEOMixin):
    parent = models.ForeignKey(
        "self",
        verbose_name="دسته‌بندی والد",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="children",
    )
    name = models.CharField("نام دسته‌بندی", max_length=120)
    slug = models.SlugField("نامک", max_length=140, unique=True, allow_unicode=True)
    description = models.TextField("توضیحات", blank=True)
    icon_name = models.CharField("نام آیکون", max_length=64, blank=True)
    display_order = models.PositiveIntegerField("ترتیب نمایش", default=0)
    is_active = models.BooleanField("فعال", default=True)

    class Meta:
        verbose_name = "دسته‌بندی"
        verbose_name_plural = "دسته‌بندی‌ها"
        ordering = ["display_order", "name"]

    def __str__(self) -> str:
        return self.name


class Brand(TimeStampedModel):
    name = models.CharField("نام برند", max_length=100)
    slug = models.SlugField("نامک", max_length=120, unique=True, allow_unicode=True)
    logo = models.ImageField("لوگو", upload_to="brands/", blank=True, null=True)
    description = models.TextField("توضیحات", blank=True)
    is_active = models.BooleanField("فعال", default=True)

    class Meta:
        verbose_name = "برند"
        verbose_name_plural = "برندها"
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class SpecGroup(models.Model):
    category = models.ForeignKey(
        Category,
        verbose_name="دسته‌بندی",
        on_delete=models.CASCADE,
        related_name="spec_groups",
    )
    name = models.CharField("نام گروه مشخصات", max_length=120)
    display_order = models.PositiveIntegerField("ترتیب نمایش", default=0)

    class Meta:
        verbose_name = "گروه مشخصات"
        verbose_name_plural = "گروه‌های مشخصات"
        ordering = ["display_order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["category", "name"],
                name="unique_spec_group_per_category",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.category.name} — {self.name}"


class SpecAttribute(models.Model):
    class DataType(models.TextChoices):
        TEXT = "text", "متنی"
        NUMBER = "number", "عددی"
        BOOLEAN = "boolean", "بولی"

    group = models.ForeignKey(
        SpecGroup,
        verbose_name="گروه مشخصات",
        on_delete=models.CASCADE,
        related_name="attributes",
    )
    name = models.CharField("نام ویژگی", max_length=120)
    slug = models.SlugField("نامک", max_length=140, allow_unicode=True)
    unit = models.CharField("واحد", max_length=30, blank=True)
    data_type = models.CharField(
        "نوع داده",
        max_length=10,
        choices=DataType.choices,
        default=DataType.TEXT,
    )
    is_filterable = models.BooleanField("قابل فیلتر", default=False)
    is_comparable = models.BooleanField("قابل مقایسه", default=True)
    is_key_spec = models.BooleanField("مشخصه کلیدی", default=False)
    display_order = models.PositiveIntegerField("ترتیب نمایش", default=0)

    class Meta:
        verbose_name = "ویژگی مشخصات"
        verbose_name_plural = "ویژگی‌های مشخصات"
        ordering = ["group", "display_order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["group", "slug"],
                name="unique_spec_attribute_slug_per_group",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.group.name})"


class Product(TimeStampedModel, SEOMixin):
    title = models.CharField("عنوان محصول", max_length=255)
    english_title = models.CharField("عنوان انگلیسی", max_length=255, blank=True)
    slug = models.SlugField("نامک", max_length=255, unique=True, allow_unicode=True)
    sku_prefix = models.CharField("پیشوند کد کالا", max_length=20, blank=True)
    category = models.ForeignKey(
        Category,
        verbose_name="دسته‌بندی",
        on_delete=models.PROTECT,
        related_name="products",
    )
    brand = models.ForeignKey(
        Brand,
        verbose_name="برند",
        on_delete=models.PROTECT,
        related_name="products",
    )
    short_description = models.TextField("توضیح کوتاه", blank=True)
    description_markdown = models.TextField("توضیحات کامل (Markdown)", blank=True)
    usage_tags = models.JSONField(
        "برچسب‌های کاربری",
        default=list,
        blank=True,
        help_text='فهرست JSON از برچسب‌ها؛ نمونه: ["gaming", "programming", "office"]',
    )
    min_price_toman = models.BigIntegerField(
        "کمترین قیمت (تومان)",
        default=0,
        db_index=True,
    )
    has_stock = models.BooleanField("موجود", default=False, db_index=True)
    is_featured = models.BooleanField("ویژه", default=False)
    is_active = models.BooleanField("فعال", default=True)

    class Meta:
        verbose_name = "محصول"
        verbose_name_plural = "محصولات"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["category", "is_active"]),
            models.Index(fields=["brand", "is_active"]),
        ]

    def __str__(self) -> str:
        return self.title


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        verbose_name="محصول",
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField("تصویر", upload_to="products/")
    alt_text = models.CharField("متن جایگزین", max_length=255, blank=True)
    is_primary = models.BooleanField("تصویر اصلی", default=False)
    display_order = models.PositiveIntegerField("ترتیب نمایش", default=0)

    class Meta:
        verbose_name = "تصویر محصول"
        verbose_name_plural = "تصاویر محصول"
        ordering = ["display_order", "id"]

    def __str__(self) -> str:
        return f"تصویر {self.product.title} ({self.display_order})"


class ProductVariant(TimeStampedModel):
    class AvailabilityStatus(models.TextChoices):
        IN_STOCK = "in_stock", "موجود"
        OUT_OF_STOCK = "out_of_stock", "ناموجود"
        CALL_FOR_PRICE = "call_for_price", "تماس برای قیمت"

    product = models.ForeignKey(
        Product,
        verbose_name="محصول",
        on_delete=models.CASCADE,
        related_name="variants",
    )
    title = models.CharField(
        "عنوان واریانت",
        max_length=255,
        help_text="نمونه: ۱ ترابایت - گارانتی ۳۶ ماهه آونگ",
    )
    sku = models.CharField("کد کالا (SKU)", max_length=64, unique=True)
    attributes_json = models.JSONField(
        "ویژگی‌های واریانت",
        default=dict,
        blank=True,
        help_text='نمونه: {"capacity": "1TB", "warranty": "36 ماه"}',
    )
    price_toman = models.BigIntegerField("قیمت (تومان)")
    compare_at_price_toman = models.BigIntegerField(
        "قیمت قبل از تخفیف (تومان)",
        null=True,
        blank=True,
    )
    stock_quantity = models.PositiveIntegerField("موجودی", default=0)
    availability_status = models.CharField(
        "وضعیت موجودی",
        max_length=20,
        choices=AvailabilityStatus.choices,
        default=AvailabilityStatus.IN_STOCK,
        db_index=True,
    )
    is_default = models.BooleanField("واریانت پیش‌فرض", default=False)
    is_active = models.BooleanField("فعال", default=True)

    class Meta:
        verbose_name = "واریانت محصول"
        verbose_name_plural = "واریانت‌های محصول"
        ordering = ["product", "price_toman"]
        indexes = [
            models.Index(fields=["product", "is_active"]),
        ]

    def __str__(self) -> str:
        return f"{self.product.title} — {self.title}"


def calculate_product_pricing(product_id: int) -> tuple[int, bool]:
    """Return (min_price_toman, has_stock) for a product's active variants.

    Uses the lowest active in-stock variant price. If no variant is in stock,
    falls back to the lowest active variant price with has_stock=False.
    """
    active_variants = ProductVariant.objects.filter(product_id=product_id, is_active=True)
    in_stock_prices = list(
        active_variants.filter(
            availability_status=ProductVariant.AvailabilityStatus.IN_STOCK,
            stock_quantity__gt=0,
        ).values_list("price_toman", flat=True)
    )
    if in_stock_prices:
        return min(in_stock_prices), True

    active_prices = list(active_variants.values_list("price_toman", flat=True))
    if active_prices:
        return min(active_prices), False
    return 0, False


def sync_product_pricing(product_id: int) -> None:
    """Recalculate and persist denormalized pricing fields on the parent product."""
    min_price_toman, has_stock = calculate_product_pricing(product_id)
    Product.objects.filter(pk=product_id).update(
        min_price_toman=min_price_toman,
        has_stock=has_stock,
    )


@receiver(post_save, sender=ProductVariant)
def handle_variant_saved(sender, instance: ProductVariant, **kwargs) -> None:
    if instance.is_default:
        ProductVariant.objects.filter(
            product_id=instance.product_id,
            is_default=True,
        ).exclude(pk=instance.pk).update(is_default=False)
    sync_product_pricing(instance.product_id)


@receiver(post_delete, sender=ProductVariant)
def handle_variant_deleted(sender, instance: ProductVariant, **kwargs) -> None:
    sync_product_pricing(instance.product_id)


class ProductSpecValue(models.Model):
    product = models.ForeignKey(
        Product,
        verbose_name="محصول",
        on_delete=models.CASCADE,
        related_name="spec_values",
    )
    attribute = models.ForeignKey(
        SpecAttribute,
        verbose_name="ویژگی",
        on_delete=models.CASCADE,
        related_name="product_values",
    )
    value_text = models.CharField("مقدار متنی", max_length=255, blank=True)
    value_number = models.FloatField("مقدار عددی", null=True, blank=True)
    value_bool = models.BooleanField("مقدار بولی", null=True, blank=True)

    class Meta:
        verbose_name = "مقدار مشخصه محصول"
        verbose_name_plural = "مقادیر مشخصات محصولات"
        ordering = ["attribute__group__display_order", "attribute__display_order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "attribute"],
                name="unique_product_spec_value",
            ),
        ]

    def __str__(self) -> str:
        value = self.value_text
        if self.value_number is not None:
            value = str(self.value_number)
        elif self.value_bool is not None:
            value = "بله" if self.value_bool else "خیر"
        return f"{self.product.title} — {self.attribute.name}: {value}"
