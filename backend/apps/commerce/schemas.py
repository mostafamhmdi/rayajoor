"""Schemas for the cart and test checkout commerce API."""

from __future__ import annotations

from datetime import datetime

from ninja import Schema
from pydantic import Field


class CartItemSchema(Schema):
    item_id: int
    variant_id: int
    product_id: int
    product_slug: str
    product_title: str
    variant_title: str
    image_url: str | None = None
    unit_price_toman: int = 0
    compare_at_price_toman: int | None = None
    quantity: int = 1
    line_total_toman: int = 0
    stock_quantity: int = 0
    availability_status: str = "in_stock"


class CartSchema(Schema):
    session_key: str
    items: list[CartItemSchema] = Field(default_factory=list)
    items_count: int = 0
    subtotal_toman: int = 0


class CartItemAddSchema(Schema):
    variant_id: int
    quantity: int = 1


class CartItemUpdateSchema(Schema):
    quantity: int


class TestCheckoutRequestSchema(Schema):
    customer_name: str
    customer_phone: str
    shipping_address_text: str
    postal_code: str = ""
    notes: str = ""


class OrderItemSnapshotSchema(Schema):
    id: int
    product_slug: str | None = None
    product_title_snapshot: str
    variant_title_snapshot: str
    unit_price_toman: int
    quantity: int
    line_total_toman: int


class PaymentTransactionSchema(Schema):
    id: int
    gateway: str
    status: str
    amount_toman: int
    authority_ref: str = ""
    ref_id: str = ""
    created_at: datetime | None = None


class TestCheckoutResponseSchema(Schema):
    session_key: str
    order_number: str
    status: str
    is_test_order: bool = True
    customer_name: str
    customer_phone: str
    shipping_address_text: str
    postal_code: str = ""
    notes: str = ""
    subtotal_toman: int = 0
    shipping_toman: int = 0
    total_toman: int = 0
    items: list[OrderItemSnapshotSchema] = Field(default_factory=list)
    transaction: PaymentTransactionSchema
    message: str = ""
    created_at: datetime | None = None
