"""Pydantic v2 schemas for the LLM SEO assistant."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class FAQSuggestion(BaseModel):
    question: str
    answer: str


class SEOOptimizationResult(BaseModel):
    meta_title: str
    meta_description: str
    suggested_slug: str
    improved_markdown: str
    secondary_markdown: str | None = None
    faq_suggestions: list[FAQSuggestion] = Field(default_factory=list)
    seo_notes: list[str] = Field(default_factory=list)
    source: Literal["llm", "mock"]
    provider_info: str
    warning: str | None = None
