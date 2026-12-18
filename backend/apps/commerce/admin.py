from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline

from .models import (
    Address,
    Cart,
    CartItem,
    Order,
    OrderItem,
    PaymentTransaction,
)


@admin.register(Address)
class AddressAdmin(ModelAdmin):
    list_display = (
        "recipient_name",
        "user",
        "province",
        "city",
        "postal_code",
        "is_default",
    )
    list_filter = ("province", "is_default")
    search_fields = (
        "recipient_name",
        "phone_number",
        "province",
        "city",
        "postal_code",
        "user__username",
    )
    autocomplete_fields = ("user",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(Cart)
class CartAdmin(ModelAdmin):
    list_display = ("id", "user", "session_key", "created_at", "updated_at")
    search_fields = ("user__username", "user__phone_number", "session_key")
    autocomplete_fields = ("user",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(CartItem)
class CartItemAdmin(ModelAdmin):
    list_display = ("cart", "variant", "quantity", "created_at")
    search_fields = (
        "cart__user__username",
        "cart__session_key",
        "variant__sku",
        "variant__title",
    )
    autocomplete_fields = ("cart", "variant")
    readonly_fields = ("created_at", "updated_at")


class OrderItemInline(TabularInline):
    model = OrderItem
    extra = 0
    fields = (
        "variant",
        "product_title_snapshot",
        "variant_title_snapshot",
        "unit_price_toman",
        "quantity",
        "line_total_toman",
    )


class PaymentTransactionInline(TabularInline):
    model = PaymentTransaction
    extra = 0
    fields = (
        "gateway",
        "amount_toman",
        "status",
        "authority_ref",
        "ref_id",
        "raw_response_json",
    )


@admin.register(Order)
class OrderAdmin(ModelAdmin):
    list_display = (
        "order_number",
        "customer_name",
        "customer_phone",
        "status",
        "total_toman",
        "is_test_order",
        "created_at",
    )
    list_filter = ("status", "is_test_order", "created_at")
    search_fields = (
        "order_number",
        "customer_name",
        "customer_phone",
        "user__username",
    )
    autocomplete_fields = ("user",)
    readonly_fields = ("created_at", "updated_at")
    inlines = [OrderItemInline, PaymentTransactionInline]
    fieldsets = (
        (
            "اطلاعات سفارش",
            {
                "fields": (
                    "order_number",
                    "user",
                    "status",
                    "is_test_order",
                    "notes",
                )
            },
        ),
        (
            "اطلاعات مشتری و ارسال",
            {
                "fields": (
                    "customer_name",
                    "customer_phone",
                    "shipping_address_text",
                    "postal_code",
                )
            },
        ),
        (
            "مبالغ (تومان)",
            {"fields": ("subtotal_toman", "shipping_toman", "total_toman")},
        ),
        ("زمان‌بندی", {"fields": ("created_at", "updated_at")}),
    )


@admin.register(OrderItem)
class OrderItemAdmin(ModelAdmin):
    list_display = (
        "order",
        "product_title_snapshot",
        "variant_title_snapshot",
        "unit_price_toman",
        "quantity",
        "line_total_toman",
    )
    search_fields = (
        "order__order_number",
        "product_title_snapshot",
        "variant_title_snapshot",
    )
    autocomplete_fields = ("order", "variant")


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(ModelAdmin):
    list_display = (
        "order",
        "gateway",
        "amount_toman",
        "status",
        "ref_id",
        "created_at",
    )
    list_filter = ("gateway", "status")
    search_fields = ("order__order_number", "authority_ref", "ref_id")
    autocomplete_fields = ("order",)
    readonly_fields = ("created_at", "updated_at")
