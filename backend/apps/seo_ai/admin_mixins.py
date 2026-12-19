"""Reusable Django Unfold admin mixin for the LLM SEO assistant."""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import unquote

from django.conf import settings
from django.contrib import messages
from django.core.exceptions import PermissionDenied
from django.http import HttpRequest, HttpResponse
from django.shortcuts import redirect
from django.template.response import TemplateResponse
from django.urls import reverse
from django.utils.http import url_has_allowed_host_and_scheme
from unfold.decorators import action

from .services import CONTENT_TYPE_LABELS, get_llm_config, optimize_content_seo

MAX_META_TITLE = 70
MAX_META_DESCRIPTION = 170


def _safe_slug(value: str) -> str:
    slug = str(value or "").strip().lower()
    slug = re.sub(r"[^a-z0-9]+", "-", slug)
    slug = re.sub(r"-{2,}", "-", slug).strip("-")
    return slug[:255]


def _normalize_faqs(raw: Any) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    if not isinstance(raw, list):
        return items
    for entry in raw:
        if not isinstance(entry, dict):
            continue
        question = str(entry.get("question", "")).strip()
        answer = str(entry.get("answer", "")).strip()
        if question and answer:
            items.append({"question": question, "answer": answer})
    return items


class SEOAIAssistantAdminMixin:
    """Adds Unfold detail/row actions to optimize SEO with an LLM (or mock)."""

    seo_ai_content_type: str = "product"
    seo_ai_primary_field: str = "description_markdown"
    seo_ai_secondary_field: str | None = None
    seo_ai_has_faq: bool = False
    seo_ai_primary_label: str = "محتوای اصلی (Markdown)"
    seo_ai_secondary_label: str = "محتوای تکمیلی (Markdown)"
    seo_ai_template_name: str = "admin/seo_ai/optimize.html"

    actions_detail = ["seo_ai_optimize"]
    actions_row = ["seo_ai_optimize"]

    # ------------------------------------------------------------------
    # Hooks that can be overridden by concrete ModelAdmins
    # ------------------------------------------------------------------
    def get_seo_ai_extra_context(self, request: HttpRequest, obj: Any) -> str:
        return ""

    def get_seo_ai_category_name(self, obj: Any) -> str:
        category = getattr(obj, "category", None)
        return getattr(category, "name", "") or ""

    # ------------------------------------------------------------------
    # Unfold action
    # ------------------------------------------------------------------
    @action(description="بهینه‌سازی سئو با هوش مصنوعی", url_path="seo-ai-optimize")
    def seo_ai_optimize(self, request: HttpRequest, object_id: Any, *args, **kwargs) -> HttpResponse:
        opts = self.model._meta
        obj = self.get_object(request, unquote(str(object_id)))
        if obj is None:
            messages.error(request, "مورد انتخاب‌شده یافت نشد.")
            return redirect(
                reverse(f"admin:{opts.app_label}_{opts.model_name}_changelist")
            )
        if not self.has_change_permission(request, obj):
            raise PermissionDenied

        change_url = reverse(
            f"admin:{opts.app_label}_{opts.model_name}_change", args=[obj.pk]
        )
        posted_action = (request.POST.get("action") or "").strip() if request.method == "POST" else ""
        if posted_action == "apply":
            return self._seo_ai_apply(request, obj, change_url)

        focus_keyword = ""
        if request.method == "POST":
            focus_keyword = (request.POST.get("focus_keyword") or "").strip()
        else:
            focus_keyword = (request.GET.get("focus_keyword") or "").strip()

        result = optimize_content_seo(
            content_type=self.seo_ai_content_type,
            title=obj.title or "",
            current_slug=obj.slug or "",
            primary_markdown=self._seo_ai_get_primary(obj),
            secondary_markdown=self._seo_ai_get_secondary(obj),
            category_name=self.get_seo_ai_category_name(obj),
            extra_context=self.get_seo_ai_extra_context(request, obj) or "",
            focus_keyword=focus_keyword,
        )
        return self._seo_ai_render(
            request,
            obj,
            change_url=change_url,
            result=result,
            focus_keyword=focus_keyword,
        )

    # ------------------------------------------------------------------
    # Field accessors
    # ------------------------------------------------------------------
    def _seo_ai_get_primary(self, obj: Any) -> str:
        return str(getattr(obj, self.seo_ai_primary_field, "") or "")

    def _seo_ai_get_secondary(self, obj: Any) -> str:
        if not self.seo_ai_secondary_field:
            return ""
        return str(getattr(obj, self.seo_ai_secondary_field, "") or "")

    # ------------------------------------------------------------------
    # Rendering
    # ------------------------------------------------------------------
    def _seo_ai_render(
        self,
        request: HttpRequest,
        obj: Any,
        *,
        change_url: str,
        result: Any,
        focus_keyword: str,
    ) -> TemplateResponse:
        opts = self.model._meta
        config = get_llm_config()
        existing_faq = (
            _normalize_faqs(getattr(obj, "faq_json", None))
            if self.seo_ai_has_faq
            else []
        )
        current = {
            "meta_title": getattr(obj, "meta_title", "") or "",
            "meta_description": getattr(obj, "meta_description", "") or "",
            "slug": getattr(obj, "slug", "") or "",
            "primary_markdown": self._seo_ai_get_primary(obj),
            "secondary_markdown": self._seo_ai_get_secondary(obj),
            "faq": existing_faq,
        }
        context = {
            **self.admin_site.each_context(request),
            "opts": opts,
            "original": obj,
            "title": "دستیار سئوی هوشمند رایا جور",
            "object_title": str(obj),
            "content_type": self.seo_ai_content_type,
            "content_type_label": CONTENT_TYPE_LABELS.get(
                self.seo_ai_content_type, self.seo_ai_content_type
            ),
            "primary_field": self.seo_ai_primary_field,
            "secondary_field": self.seo_ai_secondary_field or "",
            "primary_label": self.seo_ai_primary_label,
            "secondary_label": self.seo_ai_secondary_label,
            "has_faq": bool(self.seo_ai_has_faq),
            "existing_faq": existing_faq,
            "current": current,
            "result": result.model_dump(),
            "focus_keyword": focus_keyword,
            "change_url": change_url,
            "changelist_url": reverse(
                f"admin:{opts.app_label}_{opts.model_name}_changelist"
            ),
            "config_is_live": config["is_live"],
            "config_model": config["model"],
            "config_base_url": config["base_url"],
            "config_host": config["host"],
            "max_meta_title": MAX_META_TITLE,
            "max_meta_description": MAX_META_DESCRIPTION,
        }
        return TemplateResponse(request, self.seo_ai_template_name, context)

    # ------------------------------------------------------------------
    # Applying selected fields
    # ------------------------------------------------------------------
    def _seo_ai_apply(
        self, request: HttpRequest, obj: Any, change_url: str
    ) -> HttpResponse:
        post = request.POST
        updated: list[str] = []
        skipped: list[str] = []

        if post.get("apply_meta_title"):
            value = re.sub(r"\s+", " ", (post.get("meta_title") or "")).strip()
            obj.meta_title = value[:MAX_META_TITLE]
            updated.append("عنوان متا")
        if post.get("apply_meta_description"):
            value = re.sub(r"\s+", " ", (post.get("meta_description") or "")).strip()
            obj.meta_description = value[:MAX_META_DESCRIPTION]
            updated.append("توضیحات متا")
        if post.get("apply_slug"):
            raw_slug = (post.get("slug") or "").strip()
            slug_value = _safe_slug(raw_slug)
            if not slug_value:
                skipped.append("نامک (مقدار نامعتبر بود)")
            else:
                conflict = (
                    self.model._default_manager.exclude(pk=obj.pk)
                    .filter(slug=slug_value)
                    .exists()
                )
                if conflict:
                    skipped.append(f"نامک «{slug_value}» قبلاً استفاده شده است")
                else:
                    obj.slug = slug_value
                    updated.append("نامک")
        if post.get("apply_primary_markdown"):
            value = (post.get("primary_markdown") or "").strip()
            setattr(obj, self.seo_ai_primary_field, value)
            updated.append(self.seo_ai_primary_label)
        if post.get("apply_secondary_markdown") and self.seo_ai_secondary_field:
            value = (post.get("secondary_markdown") or "").strip()
            setattr(obj, self.seo_ai_secondary_field, value)
            updated.append(self.seo_ai_secondary_label)
        if post.get("apply_faq_json") and self.seo_ai_has_faq:
            try:
                count = int(post.get("faq_count") or 0)
            except (TypeError, ValueError):
                count = 0
            submitted_faqs: list[dict[str, str]] = []
            for index in range(max(0, min(count, 12))):
                question = (post.get(f"faq_question_{index}") or "").strip()
                answer = (post.get(f"faq_answer_{index}") or "").strip()
                if question and answer:
                    submitted_faqs.append({"question": question, "answer": answer})
            if submitted_faqs:
                mode = (post.get("faq_mode") or "replace").strip()
                if mode == "merge":
                    existing = _normalize_faqs(getattr(obj, "faq_json", None))
                    seen = {item["question"] for item in existing}
                    merged = list(existing)
                    for item in submitted_faqs:
                        if item["question"] not in seen:
                            merged.append(item)
                            seen.add(item["question"])
                    obj.faq_json = merged
                else:
                    obj.faq_json = submitted_faqs
                updated.append("پرسش‌های متداول")
            else:
                skipped.append("پرسش‌های متداول (مورد معتبری وارد نشده بود)")

        if updated:
            obj.save()
            messages.success(
                request,
                "تغییرات سئوی انتخاب‌شده با موفقیت اعمال شد: " + "، ".join(updated),
            )
        else:
            messages.warning(
                request, "هیچ فیلدی برای اعمال انتخاب یا ویرایش نشده بود."
            )
        for note in skipped:
            messages.warning(request, f"اعمال نشد: {note}")

        next_url = post.get("next") or ""
        if next_url and url_has_allowed_host_and_scheme(
            next_url, allowed_hosts={request.get_host()}, require_https=request.is_secure()
        ):
            return redirect(next_url)
        return redirect(change_url)
