from django.conf import settings
from django.db import models

from apps.core.models import TimeStampedModel


class Address(TimeStampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="کاربر",
        on_delete=models.CASCADE,
        related_name="addresses",
    )
    recipient_name = models.CharField("نام گیرنده", max_length=150)
    phone_number = models.CharField("شماره تماس", max_length=15)
    province = models.CharField("استان", max_length=80)
    city = models.CharField("شهر", max_length=100)
    street_address = models.TextField("نشانی")
    postal_code = models.CharField("کد پستی", max_length=10, blank=True)
    is_default = models.BooleanField("آدرس پیش‌فرض", default=False)

    class Meta:
        verbose_name = "آدرس"
        verbose_name_plural = "آدرس‌ها"
        ordering = ["-is_default", "-created_at"]

    def __str__(self) -> str:
        return f"{self.recipient_name} — {self.province}، {self.city}"


class Cart(TimeStampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="کاربر",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="carts",
    )
    session_key = models.CharField(
        "کلید نشست",
        max_length=64,
        db_index=True,
        null=True,
        blank=True,
    )

    class Meta:
        verbose_name = "سبد خرید"
        verbose_name_plural = "سبدهای خرید"
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        owner = self.user.username if self.user_id else (self.session_key or "مهمان")
        return f"سبد خرید #{self.pk} ({owner})"


class CartItem(TimeStampedModel):
    cart = models.ForeignKey(
        Cart,
        verbose_name="سبد خرید",
        on_delete=models.CASCADE,
        related_name="items",
    )
    variant = models.ForeignKey(
        "catalog.ProductVariant",
        verbose_name="واریانت",
        on_delete=models.CASCADE,
        related_name="cart_items",
    )
    quantity = models.PositiveIntegerField("تعداد", default=1)

    class Meta:
        verbose_name = "آیتم سبد خرید"
        verbose_name_plural = "آیتم‌های سبد خرید"
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(
                fields=["cart", "variant"],
                name="unique_cart_item_variant",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.variant.title} × {self.quantity}"


class Order(TimeStampedModel):
    class Status(models.TextChoices):
        DRAFT = "draft", "پیش‌نویس"
        PENDING_PAYMENT = "pending_payment", "در انتظار پرداخت"
        PAID = "paid", "پرداخت‌شده"
        PROCESSING = "processing", "در حال پردازش"
        SHIPPED = "shipped", "ارسال‌شده"
        DELIVERED = "delivered", "تحویل‌شده"
        CANCELLED = "cancelled", "لغوشده"

    order_number = models.CharField("شماره سفارش", max_length=32, unique=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="کاربر",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    customer_name = models.CharField("نام مشتری", max_length=150)
    customer_phone = models.CharField("شماره تماس مشتری", max_length=15)
    shipping_address_text = models.TextField("نشانی ارسال")
    postal_code = models.CharField("کد پستی", max_length=10, blank=True)
    status = models.CharField(
        "وضعیت",
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    subtotal_toman = models.BigIntegerField("جمع اقلام (تومان)", default=0)
    shipping_toman = models.BigIntegerField("هزینه ارسال (تومان)", default=0)
    total_toman = models.BigIntegerField("مبلغ کل (تومان)", default=0)
    notes = models.TextField("یادداشت", blank=True)
    is_test_order = models.BooleanField("سفارش آزمایشی", default=False)

    class Meta:
        verbose_name = "سفارش"
        verbose_name_plural = "سفارش‌ها"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"سفارش {self.order_number}"


class OrderItem(models.Model):
    order = models.ForeignKey(
        Order,
        verbose_name="سفارش",
        on_delete=models.CASCADE,
        related_name="items",
    )
    variant = models.ForeignKey(
        "catalog.ProductVariant",
        verbose_name="واریانت",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_items",
    )
    product_title_snapshot = models.CharField("عنوان محصول (اسنپ‌شات)", max_length=255)
    variant_title_snapshot = models.CharField("عنوان واریانت (اسنپ‌شات)", max_length=255)
    unit_price_toman = models.BigIntegerField("قیمت واحد (تومان)")
    quantity = models.PositiveIntegerField("تعداد", default=1)
    line_total_toman = models.BigIntegerField("جمع ردیف (تومان)")

    class Meta:
        verbose_name = "آیتم سفارش"
        verbose_name_plural = "آیتم‌های سفارش"
        ordering = ["id"]

    def __str__(self) -> str:
        return f"{self.product_title_snapshot} × {self.quantity}"


class PaymentTransaction(TimeStampedModel):
    class Gateway(models.TextChoices):
        MOCK = "mock", "آزمایشی (Mock)"
        ZARINPAL = "zarinpal", "زرین‌پال"
        IDPAY = "idpay", "آیدی‌پی"

    class Status(models.TextChoices):
        INITIATED = "initiated", "آغازشده"
        VERIFIED = "verified", "تأییدشده"
        FAILED = "failed", "ناموفق"
        CANCELLED = "cancelled", "لغوشده"

    order = models.ForeignKey(
        Order,
        verbose_name="سفارش",
        on_delete=models.CASCADE,
        related_name="transactions",
    )
    gateway = models.CharField(
        "درگاه پرداخت",
        max_length=20,
        choices=Gateway.choices,
        default=Gateway.MOCK,
    )
    amount_toman = models.BigIntegerField("مبلغ (تومان)")
    authority_ref = models.CharField("کد مرجع درگاه", max_length=128, blank=True)
    ref_id = models.CharField("شماره پیگیری", max_length=128, blank=True)
    status = models.CharField(
        "وضعیت",
        max_length=20,
        choices=Status.choices,
        default=Status.INITIATED,
        db_index=True,
    )
    raw_response_json = models.JSONField("پاسخ خام درگاه", default=dict, blank=True)

    class Meta:
        verbose_name = "تراکنش پرداخت"
        verbose_name_plural = "تراکنش‌های پرداخت"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.get_gateway_display()} — {self.order.order_number} ({self.amount_toman:,} تومان)"
