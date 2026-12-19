"""Celery tasks keeping the Meilisearch products index in sync."""

from __future__ import annotations

import logging

from celery import shared_task

from .search import delete_product_document, sync_product_document

logger = logging.getLogger(__name__)


@shared_task(name="catalog.sync_product_to_meilisearch")
def sync_product_to_meilisearch_task(product_id: int) -> bool:
    try:
        sync_product_document(int(product_id))
        return True
    except Exception:
        logger.exception("Failed to sync product %s to Meilisearch.", product_id)
        return False


@shared_task(name="catalog.delete_product_from_meilisearch")
def delete_product_from_meilisearch_task(product_id: int) -> bool:
    try:
        delete_product_document(int(product_id))
        return True
    except Exception:
        logger.exception("Failed to delete product %s from Meilisearch.", product_id)
        return False
