"""Signals scheduling Meilisearch sync after catalog writes commit."""

from __future__ import annotations

import logging

from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Product, ProductImage, ProductSpecValue, ProductVariant
from .tasks import sync_product_to_meilisearch_task

logger = logging.getLogger(__name__)


def _schedule_product_sync(product_id: int | None, using: str | None = None) -> None:
    if not product_id:
        return

    def _dispatch() -> None:
        try:
            sync_product_to_meilisearch_task.delay(int(product_id))
        except Exception as exc:
            logger.warning(
                "Could not enqueue Meilisearch sync for product %s: %s",
                product_id,
                exc,
            )

    try:
        transaction.on_commit(_dispatch, using=using)
    except Exception as exc:
        logger.warning(
            "Could not register on_commit Meilisearch sync for product %s: %s",
            product_id,
            exc,
        )


@receiver(post_save, sender=Product)
@receiver(post_delete, sender=Product)
def handle_product_change(sender, instance: Product, **kwargs) -> None:
    _schedule_product_sync(instance.pk, kwargs.get("using"))


@receiver(post_save, sender=ProductVariant)
@receiver(post_delete, sender=ProductVariant)
def handle_variant_change(sender, instance: ProductVariant, **kwargs) -> None:
    _schedule_product_sync(instance.product_id, kwargs.get("using"))


@receiver(post_save, sender=ProductSpecValue)
@receiver(post_delete, sender=ProductSpecValue)
def handle_spec_value_change(sender, instance: ProductSpecValue, **kwargs) -> None:
    _schedule_product_sync(instance.product_id, kwargs.get("using"))


@receiver(post_save, sender=ProductImage)
@receiver(post_delete, sender=ProductImage)
def handle_product_image_change(sender, instance: ProductImage, **kwargs) -> None:
    _schedule_product_sync(instance.product_id, kwargs.get("using"))
