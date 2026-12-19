"""Rebuild the Meilisearch products index from active PostgreSQL products."""

from __future__ import annotations

from django.core.management.base import BaseCommand
from django.db.models import Prefetch

from apps.catalog.models import Product, ProductImage, ProductSpecValue
from apps.catalog.search import (
    INDEX_NAME,
    build_product_document,
    configure_products_index,
    get_meili_client,
    get_task_uid,
    wait_for_task,
)


class Command(BaseCommand):
    help = (
        "Configure the Meilisearch products index and reindex all active "
        "products from PostgreSQL."
    )

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            "--batch-size",
            type=int,
            default=50,
            help="Number of product documents sent per Meilisearch batch (default: 50).",
        )

    def handle(self, *args, **options) -> None:
        batch_size = max(1, int(options.get("batch_size") or 50))
        self.stdout.write(
            self.style.MIGRATE_HEADING("Configuring Meilisearch products index...")
        )
        configure_products_index(wait=True)

        client = get_meili_client()
        index = client.index(INDEX_NAME)

        self.stdout.write("Clearing existing documents from the index...")
        delete_task = index.delete_all_documents()
        delete_uid = get_task_uid(delete_task)
        if delete_uid is not None:
            wait_for_task(client, delete_uid, timeout_in_ms=120000)

        queryset = (
            Product.objects.filter(is_active=True)
            .select_related("category", "brand")
            .prefetch_related(
                Prefetch(
                    "images",
                    queryset=ProductImage.objects.order_by("display_order", "id"),
                ),
                Prefetch(
                    "spec_values",
                    queryset=ProductSpecValue.objects.select_related(
                        "attribute", "attribute__group"
                    ).order_by(
                        "attribute__group__display_order",
                        "attribute__display_order",
                        "id",
                    ),
                ),
            )
            .order_by("id")
        )

        total = 0
        batch: list[dict] = []
        for product in queryset:
            batch.append(build_product_document(product))
            if len(batch) >= batch_size:
                self._flush_batch(client, index, batch)
                total += len(batch)
                batch = []
        if batch:
            self._flush_batch(client, index, batch)
            total += len(batch)

        self.stdout.write(
            self.style.SUCCESS(
                f"Indexed {total} active products into Meilisearch index '{INDEX_NAME}'."
            )
        )

    def _flush_batch(self, client, index, batch: list[dict]) -> None:
        task = index.add_documents(batch, primary_key="id")
        task_uid = get_task_uid(task)
        if task_uid is not None:
            wait_for_task(client, task_uid, timeout_in_ms=120000)
