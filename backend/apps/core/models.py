from django.contrib.auth.models import AbstractUser
from django.db import models


class TimeStampedModel(models.Model):
    """Abstract base model with creation and update timestamps."""

    created_at = models.DateTimeField("تاریخ ایجاد", auto_now_add=True)
    updated_at = models.DateTimeField("آخرین به‌روزرسانی", auto_now=True)

    class Meta:
        abstract = True


class SEOMixin(models.Model):
    """Abstract mixin with SEO metadata fields."""

    meta_title = models.CharField("عنوان متا", max_length=70, blank=True)
    meta_description = models.CharField("توضیحات متا", max_length=170, blank=True)
    canonical_url = models.URLField("آدرس کانونیکال", blank=True)
    og_image = models.ImageField(
        "تصویر اشتراک‌گذاری",
        upload_to="seo/",
        blank=True,
        null=True,
    )
    noindex = models.BooleanField("عدم ایندکس (noindex)", default=False)

    class Meta:
        abstract = True


class User(AbstractUser):
    """Custom user model; phone number is nullable until OTP login lands."""

    phone_number = models.CharField(
        "شماره موبایل",
        max_length=15,
        unique=True,
        null=True,
        blank=True,
    )

    class Meta:
        verbose_name = "کاربر"
        verbose_name_plural = "کاربران"

    def __str__(self) -> str:
        return self.get_full_name() or self.username
