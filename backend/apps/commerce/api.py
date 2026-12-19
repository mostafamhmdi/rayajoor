"""Commerce API: header-based guest cart and Phase-1 test checkout."""

from __future__ import annotations

import uuid

from django.db import transaction
from django.db.models import Prefetch
from django.http import HttpRequest
from django.utils import timezone
from ninja import Router
from ninja.errors import HttpError

from apps.catalog.models import ProductImage, ProductVariant
from apps.catalog.schemas import get_primary_image_url

from .models import Cart, CartItem, Order, OrderItem, PaymentTransaction
from .schemas import (
    CartItemAddSchema,
    CartItemSchema,
    CartItemUpdateSchema,
    CartSchema,
    OrderItemSnapshotSchema,
    PaymentTransactionSchema,
    TestCheckoutRequestSchema,
    TestCheckoutResponseSchema,
)

router = Router(tags=["commerce"])

CHECKOUT_MESSAGE = (
    "سفارش آزمایشی با موفقیت ثبت شد. درگاه پرداخت در حالت آزمایشی (Mock) است "
    "و پرداخت واقعی انجام نشده است."
)


# ---------------------------------------------------------------------------
# Session & serialization helpers
# ---------------------------------------------------------------------------
def _resolve_session_key(request: HttpRequest) -> str:
    raw = request.headers.get("X-Cart-Session") or request.META.get(
        "HTTP_X_CART_SESSION"
    ) or ""
    session_key = str(raw).strip()[:64]
    if not session_key:
        session_key = uuid.uuid4().hex
    return session_key


def _find_cart(session_key: str) -> Cart | None:
    return (
        Cart.objects.filter(session_key=session_key)
        .order_by("-updated_at", "-id")
        .first()
    )


def _get_or_create_cart(session_key: str) -> Cart:
    cart = _find_cart(session_key)
    if cart is None:
        cart = Cart.objects.create(session_key=session_key)
    return cart


def _serialize_cart(request: HttpRequest, session_key: str, cart: Cart | None) -> CartSchema:
    if cart is None:
        return CartSchema(session_key=session_key, items=[], items_count=0, subtotal_toman=0)
    cart_items = (
        cart.items.select_related(
            "variant",
            "variant__product",
            "variant__product__brand",
            "variant__product__category",
        )
        .prefetch_related(
            Prefetch(
                "variant__product__images",
                queryset=ProductImage.objects.order_by("display_order", "id"),
            )
        )
        .order_by("id")
    )
    items: list[CartItemSchema] = []
    items_count = 0
    subtotal = 0
    for item in cart_items:
        variant = item.variant
        product = variant.product
        unit_price = int(variant.price_toman)
        line_total = unit_price * item.quantity
        items_count += item.quantity
        subtotal += line_total
        items.append(
            CartItemSchema(
                item_id=item.id,
                variant_id=variant.id,
                product_id=product.id,
                product_slug=product.slug,
                product_title=product.title,
                variant_title=variant.title,
                image_url=get_primary_image_url(product, request),
                unit_price_toman=unit_price,
                compare_at_price_toman=variant.compare_at_price_toman,
                quantity=item.quantity,
                line_total_toman=line_total,
                stock_quantity=variant.stock_quantity,
                availability_status=variant.availability_status,
            )
        )
    return CartSchema(
        session_key=session_key,
        items=items,
        items_count=items_count,
        subtotal_toman=subtotal,
    )


def _generate_order_number() -> str:
    date_part = timezone.localdate().strftime("%Y%m%d")
    for _ in range(20):
        candidate = f"RJ-{date_part}-{uuid.uuid4().hex[:4].upper()}"
        if not Order.objects.filter(order_number=candidate).exists():
            return candidate
    return f"RJ-{date_part}-{uuid.uuid4().hex[:8].upper()}"


# ---------------------------------------------------------------------------
# Cart endpoints
# ---------------------------------------------------------------------------
@router.get("/cart", response=CartSchema, summary="Get current cart")
def get_cart(request: HttpRequest) -> CartSchema:
    session_key = _resolve_session_key(request)
    cart = _find_cart(session_key)
    return _serialize_cart(request, session_key, cart)


@router.post("/cart/items", response=CartSchema, summary="Add item to cart")
def add_cart_item(request: HttpRequest, payload: CartItemAddSchema) -> CartSchema:
    session_key = _resolve_session_key(request)
    quantity = int(payload.quantity or 1)
    if quantity <= 0:
        raise HttpError(400, "تعداد باید حداقل ۱ عدد باشد.")
    variant = (
        ProductVariant.objects.select_related("product")
        .filter(pk=payload.variant_id)
        .first()
    )
    if variant is None or not variant.is_active or not variant.product.is_active:
        raise HttpError(404, "محصول یا واریانت انتخابی یافت نشد.")
    if (
        variant.availability_status != ProductVariant.AvailabilityStatus.IN_STOCK
        or variant.stock_quantity <= 0
    ):
        raise HttpError(400, "این واریانت در حال حاضر موجود نیست.")

    cart = _get_or_create_cart(session_key)
    item = CartItem.objects.filter(cart=cart, variant=variant).first()
    new_quantity = (item.quantity if item else 0) + quantity
    if new_quantity > variant.stock_quantity:
        raise HttpError(
            400, f"حداکثر موجودی این واریانت {variant.stock_quantity} عدد است."
        )
    if item is None:
        CartItem.objects.create(cart=cart, variant=variant, quantity=new_quantity)
    else:
        item.quantity = new_quantity
        item.save(update_fields=["quantity", "updated_at"])
    cart.save(update_fields=["updated_at"])
    return _serialize_cart(request, session_key, cart)


@router.patch("/cart/items/{item_id}", response=CartSchema, summary="Update cart item quantity")
def update_cart_item(
    request: HttpRequest, item_id: int, payload: CartItemUpdateSchema
) -> CartSchema:
    session_key = _resolve_session_key(request)
    cart = _find_cart(session_key)
    if cart is None:
        raise HttpError(404, "سبد خرید یافت نشد.")
    item = cart.items.select_related("variant").filter(pk=item_id).first()
    if item is None:
        raise HttpError(404, "آیتم مورد نظر در سبد خرید یافت نشد.")
    quantity = int(payload.quantity)
    if quantity <= 0:
        item.delete()
    else:
        variant = item.variant
        if (
            variant.availability_status != ProductVariant.AvailabilityStatus.IN_STOCK
            or variant.stock_quantity <= 0
        ):
            raise HttpError(400, "این واریانت در حال حاضر موجود نیست.")
        if quantity > variant.stock_quantity:
            raise HttpError(
                400, f"حداکثر موجودی این واریانت {variant.stock_quantity} عدد است."
            )
        item.quantity = quantity
        item.save(update_fields=["quantity", "updated_at"])
    cart.save(update_fields=["updated_at"])
    return _serialize_cart(request, session_key, cart)


@router.delete("/cart/items/{item_id}", response=CartSchema, summary="Remove item from cart")
def delete_cart_item(request: HttpRequest, item_id: int) -> CartSchema:
    session_key = _resolve_session_key(request)
    cart = _find_cart(session_key)
    if cart is None:
        raise HttpError(404, "سبد خرید یافت نشد.")
    item = cart.items.filter(pk=item_id).first()
    if item is None:
        raise HttpError(404, "آیتم مورد نظر در سبد خرید یافت نشد.")
    item.delete()
    cart.save(update_fields=["updated_at"])
    return _serialize_cart(request, session_key, cart)


# ---------------------------------------------------------------------------
# Test checkout
# ---------------------------------------------------------------------------
@router.post(
    "/orders/test-checkout",
    response=TestCheckoutResponseSchema,
    summary="Create a test order from the cart",
)
def test_checkout(
    request: HttpRequest, payload: TestCheckoutRequestSchema
) -> TestCheckoutResponseSchema:
    session_key = _resolve_session_key(request)
    customer_name = (payload.customer_name or "").strip()
    customer_phone = (payload.customer_phone or "").strip()
    shipping_address_text = (payload.shipping_address_text or "").strip()
    postal_code = (payload.postal_code or "").strip()
    notes = (payload.notes or "").strip()

    if not customer_name:
        raise HttpError(400, "نام و نام خانوادگی را وارد کنید.")
    if not customer_phone:
        raise HttpError(400, "شماره تماس را وارد کنید.")
    if len(customer_phone) > 15:
        raise HttpError(400, "شماره تماس بیش از حد مجاز است.")
    if not shipping_address_text:
        raise HttpError(400, "نشانی ارسال را وارد کنید.")
    if len(postal_code) > 10:
        raise HttpError(400, "کد پستی معتبر نیست.")

    cart = _find_cart(session_key)
    if cart is None:
        raise HttpError(400, "سبد خرید شما خالی است.")
    cart_items = list(
        cart.items.select_related("variant", "variant__product").order_by("id")
    )
    if not cart_items:
        raise HttpError(400, "سبد خرید شما خالی است.")

    lines: list[tuple[ProductVariant, int, int]] = []
    subtotal = 0
    for item in cart_items:
        variant = item.variant
        if not variant.is_active or not variant.product.is_active:
            raise HttpError(400, f"واریانت «{variant.title}» در حال حاضر فعال نیست.")
        if (
            variant.availability_status != ProductVariant.AvailabilityStatus.IN_STOCK
            or variant.stock_quantity < item.quantity
        ):
            raise HttpError(400, f"موجودی واریانت «{variant.title}» کافی نیست.")
        line_total = int(variant.price_toman) * item.quantity
        subtotal += line_total
        lines.append((variant, item.quantity, line_total))

    shipping = 0
    total = subtotal + shipping

    with transaction.atomic():
        order = Order.objects.create(
            order_number=_generate_order_number(),
            user=None,
            customer_name=customer_name,
            customer_phone=customer_phone,
            shipping_address_text=shipping_address_text,
            postal_code=postal_code,
            status=Order.Status.DRAFT,
            subtotal_toman=subtotal,
            shipping_toman=shipping,
            total_toman=total,
            notes=notes,
            is_test_order=True,
        )
        OrderItem.objects.bulk_create(
            [
                OrderItem(
                    order=order,
                    variant=variant,
                    product_title_snapshot=variant.product.title,
                    variant_title_snapshot=variant.title,
                    unit_price_toman=int(variant.price_toman),
                    quantity=quantity,
                    line_total_toman=line_total,
                )
                for variant, quantity, line_total in lines
            ]
        )
        payment = PaymentTransaction.objects.create(
            order=order,
            gateway=PaymentTransaction.Gateway.MOCK,
            amount_toman=total,
            status=PaymentTransaction.Status.INITIATED,
            raw_response_json={
                "mode": "test_checkout",
                "message": "Mock payment initiated for test order",
            },
        )
        cart.delete()

    created_items = list(
        order.items.select_related("variant", "variant__product").order_by("id")
    )
    return TestCheckoutResponseSchema(
        session_key=session_key,
        order_number=order.order_number,
        status=order.status,
        is_test_order=order.is_test_order,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        shipping_address_text=order.shipping_address_text,
        postal_code=order.postal_code,
        notes=order.notes,
        subtotal_toman=order.subtotal_toman,
        shipping_toman=order.shipping_toman,
        total_toman=order.total_toman,
        items=[
            OrderItemSnapshotSchema(
                id=item.id,
                product_slug=item.variant.product.slug if item.variant else None,
                product_title_snapshot=item.product_title_snapshot,
                variant_title_snapshot=item.variant_title_snapshot,
                unit_price_toman=item.unit_price_toman,
                quantity=item.quantity,
                line_total_toman=item.line_total_toman,
            )
            for item in created_items
        ],
        transaction=PaymentTransactionSchema(
            id=payment.id,
            gateway=payment.gateway,
            status=payment.status,
            amount_toman=payment.amount_toman,
            authority_ref=payment.authority_ref,
            ref_id=payment.ref_id,
            created_at=payment.created_at,
        ),
        message=CHECKOUT_MESSAGE,
        created_at=order.created_at,
    )
