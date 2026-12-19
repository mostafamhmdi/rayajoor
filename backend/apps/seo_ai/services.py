"""LLM-powered (OpenAI-compatible) SEO optimization with deterministic mock fallback."""

from __future__ import annotations

import hashlib
import json
import re
from typing import Any, Literal
from urllib.parse import urlparse

from django.conf import settings

from .schemas import FAQSuggestion, SEOOptimizationResult

ContentType = Literal["product", "best_of", "blog"]

MOCK_PROVIDER_NO_KEY = "حالت آزمایشی (Mock) - کلید LLM_API_KEY تنظیم نشده"

MOCK_ACTIVATION_BANNER = (
    "کلید LLM_API_KEY تنظیم نشده است؛ پیشنهادهای زیر به‌صورت آزمایشی (Mock) و بدون "
    "تماس با سرویس هوش مصنوعی تولید شده‌اند. برای فعال‌سازی حالت زنده، مقدار "
    "LLM_API_KEY، LLM_BASE_URL و LLM_MODEL را در فایل .env تنظیم کنید "
    "(نمونه AvalAI: https://api.avalai.ir/v1 — نمونه MetisAI: https://api.metisai.ir/openai/v1)."
)

CONTENT_TYPE_LABELS: dict[str, str] = {
    "product": "محصول",
    "best_of": "صفحه بهترین‌ها",
    "blog": "نوشته بلاگ",
}


# ---------------------------------------------------------------------------
# Config helpers
# ---------------------------------------------------------------------------
def get_llm_config() -> dict[str, Any]:
    api_key = str(getattr(settings, "LLM_API_KEY", "aa-agYXe6QlDzEFqFbERgk3bLgWRRrcs8kJjxuN24RFPY6GeCUy") or "aa-agYXe6QlDzEFqFbERgk3bLgWRRrcs8kJjxuN24RFPY6GeCUy").strip()
    base_url = str(
        getattr(settings, "LLM_BASE_URL", "https://api.avalai.ir/v1") or "https://api.avalai.ir/v1"
    ).strip().rstrip("/")
    model = str(getattr(settings, "LLM_MODEL", "gemma-4-31b-it") or "gemma-4-31b-it").strip()
    try:
        timeout = int(getattr(settings, "LLM_TIMEOUT_SECONDS", 45) or 45)
    except (TypeError, ValueError):
        timeout = 45
    headers = getattr(settings, "LLM_EXTRA_HEADERS", {}) or {}
    if not isinstance(headers, dict):
        headers = {}
    headers = {str(k): str(v) for k, v in headers.items() if str(k).strip()}
    host = urlparse(base_url).netloc or base_url
    return {
        "api_key": api_key,
        "base_url": base_url,
        "model": model,
        "timeout": max(5, timeout),
        "headers": headers,
        "host": host,
        "is_live": bool(api_key),
    }


# ---------------------------------------------------------------------------
# Prompt construction
# ---------------------------------------------------------------------------
def _build_system_prompt(content_type: str) -> str:
    positioning = (
        "«رایا جور» یک فروشگاه اینترنتی تخصصی سخت‌افزار کامپیوتر، مانیتور، قطعات و "
        "لوازم دیجیتال در ایران است (با قیمت شفاف تومان، اصالت کالا و خرید مستقیم). "
        "ابزارهای مشاور خرید، مقایسه و مجله به عنوان ارزش افزوده برای هدایت کاربر به خرید عمل می‌کنند."
    )
    if content_type == "product":
        goal = (
            "هدف صفحه محصول: سئوی تجاری و خرید‌محور (Transactional / Commercial) با قصد خرید بالا. "
            "بر مزایای واقعی محصول، کاربردها، قیمت تومان، گارانتی و اعتماد خرید تمرکز کن."
        )
    elif content_type == "best_of":
        goal = (
            "هدف صفحه بهترین‌ها: سئوی مقایسه‌ای با قصد خرید بالا (High-intent Comparison / Buyer Guide). "
            "مزایا و معایب، معیار انتخاب، رتبه‌بندی محصولات و راهنمای خرید را شفاف و متقاعدکننده بنویس."
        )
    else:
        goal = (
            "هدف نوشته بلاگ: سئوی آموزشی و اطلاعاتی (Informational) همراه با هدایت طبیعی و "
            "تبدیل‌محور به محصولات مرتبط فروشگاه، بدون لحن تبلیغاتی اغراق‌شده."
        )
    return (
        "تو یک متخصص ارشد سئوی فارسی و تولید محتوای تجاری برای فروشگاه «رایا جور» هستی.\n"
        f"جایگاه برند: {positioning}\n"
        f"{goal}\n\n"
        "قواعد خروجی:\n"
        "1) فقط و فقط یک شیء JSON معتبر و کامل برگردان؛ هیچ متن اضافه، توضیح یا بلوک کد خارج از JSON ننویس.\n"
        "2) کلیدهای خروجی دقیقاً این‌ها باشند:\n"
        '   {"meta_title": "...", "meta_description": "...", "suggested_slug": "...", '
        '"improved_markdown": "...", "secondary_markdown": "..." یا null, '
        '"faq_suggestions": [{"question": "...", "answer": "..."}], "seo_notes": ["..."]}\n'
        "3) زبان خروجی فارسی طبیعی، روان، انسانی و بازاریابی‌شده است؛ هرگز رباتیک یا کیورد‌استاف (Keyword Stuffing) نباش.\n"
        "4) meta_title بین ۵۰ تا ۶۰ کاراکتر فارسی (حداکثر ۷۰) و شامل کلمه کلیدی اصلی باشد.\n"
        "5) meta_description بین ۱۴۰ تا ۱۵۵ کاراکتر فارسی (حداکثر ۱۷۰) با دعوت به اقدام طبیعی باشد.\n"
        "6) suggested_slug فقط حروف کوچک انگلیسی a-z، اعداد و خط تیره (kebab-case) باشد.\n"
        "7) improved_markdown یک متن کامل و ساختاریافته با سلسله‌مراتب صحیح H2 (##) و H3 (###) باشد.\n"
        "8) secondary_markdown فقط برای صفحه‌های بهترین‌ها (راهنمای خرید) الزامی است؛ برای بقیه null باشد.\n"
        "9) faq_suggestions شامل ۳ تا ۴ پرسش و پاسخ واقعی و مفید فارسی باشد.\n"
        "10) seo_notes شامل ۳ تا ۴ توصیه کوتاه و عملیاتی سئو به زبان فارسی باشد."
    )


def _build_user_prompt(
    *,
    content_type: str,
    title: str,
    current_slug: str,
    primary_markdown: str,
    secondary_markdown: str,
    category_name: str,
    extra_context: str,
    focus_keyword: str,
) -> str:
    label = CONTENT_TYPE_LABELS.get(content_type, content_type)
    lines = [
        f"نوع محتوا: {label} ({content_type})",
        f"عنوان فعلی: {title}",
        f"نامک فعلی (slug): {current_slug or '—'}",
    ]
    if category_name.strip():
        lines.append(f"دسته‌بندی: {category_name.strip()}")
    if focus_keyword.strip():
        lines.append(f"کلمه کلیدی هدف (باید در عنوان متا و H2 اصلی لحاظ شود): {focus_keyword.strip()}")
    if extra_context.strip():
        lines.append("اطلاعات تکمیلی و زمینه محصول/محتوا:\n" + extra_context.strip()[:1800])
    lines.append(
        "متن فعلی (Markdown) برای بازنویسی، بهبود ساختار و تقویت سئو:\n"
        + (primary_markdown.strip()[:5000] or "(خالی — از نو بنویس)")
    )
    if content_type == "best_of":
        lines.append(
            "راهنمای خرید فعلی (Markdown) برای secondary_markdown:\n"
            + (secondary_markdown.strip()[:3000] or "(خالی — از نو بنویس)")
        )
    lines.append(
        "حالا شیء JSON را با همان کلیدهای خواسته‌شده و فقط به زبان فارسی برگردان."
    )
    return "\n\n".join(lines)


# ---------------------------------------------------------------------------
# Robust JSON parsing & normalization
# ---------------------------------------------------------------------------
def _extract_json_object(raw: str) -> dict[str, Any]:
    text = (raw or "").strip()
    if not text:
        raise ValueError("پاسخ خالی از مدل دریافت شد")
    fence = re.search(r"```(?:json)?\s*(.*?)```", text, flags=re.DOTALL | re.IGNORECASE)
    if fence:
        text = fence.group(1).strip()
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except ValueError:
        pass
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        parsed = json.loads(text[start : end + 1])
        if isinstance(parsed, dict):
            return parsed
    raise ValueError("ساختار JSON معتبر در پاسخ مدل یافت نشد")


def clean_ascii_slug(value: str) -> str:
    slug = str(value or "").strip().lower()
    slug = re.sub(r"[^a-z0-9]+", "-", slug)
    slug = re.sub(r"-{2,}", "-", slug).strip("-")
    return slug[:240]


def _clean_meta_title(value: str, fallback: str) -> str:
    text = re.sub(r"\s+", " ", str(value or "")).strip()
    if not text:
        return fallback
    return text[:70]


def _clean_meta_description(value: str, fallback: str) -> str:
    text = re.sub(r"\s+", " ", str(value or "")).strip()
    if not text:
        return fallback
    if len(text) > 170:
        cut = text[:170]
        space = cut.rfind(" ")
        if space > 120:
            cut = cut[:space]
        text = cut.rstrip("،,.;:| ") + "…"
        if len(text) > 170:
            text = text[:170]
    return text


def _parse_faqs(raw: Any, fallback: list[FAQSuggestion]) -> list[FAQSuggestion]:
    items: list[FAQSuggestion] = []
    if isinstance(raw, list):
        for entry in raw:
            if not isinstance(entry, dict):
                continue
            question = str(entry.get("question", "")).strip()
            answer = str(entry.get("answer", "")).strip()
            if question and answer:
                items.append(FAQSuggestion(question=question, answer=answer))
    if not items:
        items = list(fallback)
    return items[:4]


def _parse_notes(raw: Any, fallback: list[str]) -> list[str]:
    notes: list[str] = []
    if isinstance(raw, list):
        for entry in raw:
            text = str(entry).strip()
            if text and text not in notes:
                notes.append(text)
    if not notes:
        notes = list(fallback)
    return notes[:5]


# ---------------------------------------------------------------------------
# Deterministic mock generator
# ---------------------------------------------------------------------------
def _fit_meta_title(parts: list[str], max_len: int = 60) -> str:
    cleaned = [re.sub(r"\s+", " ", part).strip() for part in parts if part and part.strip()]
    if not cleaned:
        return "رایا جور | فروشگاه تخصصی سخت‌افزار"
    chosen = ""
    for part in cleaned:
        candidate = f"{chosen} | {part}" if chosen else part
        if len(candidate) <= max_len:
            chosen = candidate
        elif not chosen:
            cut = part[:max_len]
            space = cut.rfind(" ")
            if space >= 30:
                cut = cut[:space]
            chosen = cut.rstrip(" |،-")
            break
        else:
            break
    if len(chosen) > 70:
        chosen = chosen[:70].rstrip(" |،-")
    return chosen


def _fit_meta_description(primary: str, extras: list[str]) -> str:
    text = re.sub(r"\s+", " ", primary or "").strip()
    for extra in extras:
        extra = re.sub(r"\s+", " ", extra or "").strip()
        if not extra:
            continue
        candidate = f"{text} {extra}".strip()
        if len(candidate) <= 155:
            text = candidate
        elif len(text) < 130 and len(candidate) <= 170:
            text = candidate
            break
        else:
            break
    if len(text) > 155:
        cut = text[:155]
        space = cut.rfind(" ")
        if space >= 120:
            cut = cut[:space]
        text = cut.rstrip("،,.;:| ") + "…"
        if len(text) > 170:
            text = text[:170]
    return text


def _slug_from_input(title: str, current_slug: str, focus_keyword: str, content_type: str) -> str:
    for candidate in (current_slug, focus_keyword):
        cleaned = clean_ascii_slug(candidate)
        if cleaned:
            return cleaned
    digest = hashlib.md5(f"{content_type}:{title}".encode("utf-8")).hexdigest()[:8]
    return f"{content_type.replace('_', '-')}-{digest}"


def _mock_markdown(
    *,
    content_type: str,
    title: str,
    category_name: str,
    extra_context: str,
    focus_keyword: str,
) -> tuple[str, str | None]:
    keyword = focus_keyword.strip() or title
    category = category_name.strip() or "محصولات کامپیوتری"
    context_lines = [
        line.strip(" -•\t")
        for line in (extra_context or "").splitlines()
        if line.strip() and not line.strip().startswith(("دسته‌بندی:", "برند:"))
    ][:6]

    if content_type == "product":
        context_block = ""
        if context_lines:
            context_block = (
                "\n### مشخصات و نکات کلیدی\n"
                + "\n".join(f"- {line}" for line in context_lines[:5])
                + "\n"
            )
        primary = f"""## معرفی {title}
{title} یکی از گزینه‌های شایسته توجه در دسته {category} است که در فروشگاه تخصصی رایا جور با قیمت شفاف تومان، اصالت کالا و گارانتی معتبر عرضه می‌شود. اگر به دنبال انتخابی مطمئن با کاربری مشخص هستید، بررسی دقیق ویژگی‌ها و مقایسه آن با گزینه‌های هم‌رده کمک می‌کند بهترین تصمیم را بگیرید.

### ویژگی‌های کلیدی {keyword}
- طراحی و ساخت با کیفیت برای استفاده روزمره و حرفه‌ای
- عملکرد قابل اتکا متناسب با نیاز واقعی کاربران ایرانی
- پشتیبانی و خدمات پس از فروش معتبر در رایا جور

{context_block}
### چرا خرید {title} از رایا جور؟
رایا جور به عنوان فروشگاه تخصصی سخت‌افزار و لوازم دیجیتال، قیمت‌ها را به‌صورت شفاف و به تومان نمایش می‌دهد تا بدون ابهام تصمیم بگیرید. کارشناسان ما در انتخاب واریانت مناسب کنار شما هستند و ارسال کالا با بسته‌بندی ایمن انجام می‌شود.

### جمع‌بندی و پیشنهاد خرید
اگر {title} با نیاز و بودجه شما هماهنگ است، همین حالا مشخصات کامل و گزینه‌های قیمتی آن را بررسی کنید و با اطمینان از اصالت کالا خرید خود را نهایی کنید."""
        return primary, None

    if content_type == "best_of":
        context_block = (
            "### گزینه‌های برتر بررسی‌شده در این راهنما\n"
            + "\n".join(f"{index}. {line}" for index, line in enumerate(context_lines, start=1))
            + "\n"
            if context_lines
            else ""
        )
        primary = f"""## {title}
انتخاب {keyword} مناسب می‌تواند بهره‌وری، راحتی و هزینه‌های شما را به‌طور محسوسی بهبود دهد. در این راهنما بهترین گزینه‌های موجود در دسته {category} را از نگاه کارشناسان رایا جور بررسی کرده‌ایم تا با مقایسه مزایا، معایب و قیمت لحظه‌ای تومان، خرید مطمئن‌تری داشته باشید.

### معیارهای انتخاب ما
- کیفیت ساخت، دوام و اعتبار برند
- تناسب عملکرد و مشخصات فنی با نیاز واقعی کاربر
- ارزش خرید در برابر قیمت تومان و گارانتی معتبر
- پشتیبانی و خدمات پس از فروش در ایران

{context_block}
### نکات مهم پیش از خرید {keyword}
پیش از نهایی کردن خرید، نیاز واقعی خود، فضای موجود و بودجه‌بندی‌تان را مشخص کنید. مقایسه مشخصات فنی کنار قیمت تومان به شما کمک می‌کند از پرداخت هزینه برای امکاناتی که استفاده نمی‌کنید جلوگیری کنید.

### جمع‌بندی
گزینه‌های معرفی‌شده در این صفحه از میان محصولات فعال رایا جور انتخاب شده‌اند و قیمت و موجودی آن‌ها به‌صورت لحظه‌ای به‌روزرسانی می‌شود. با بررسی مقایسه‌ای می‌توانید مناسب‌ترین گزینه را برای نیاز و بودجه خود انتخاب کنید."""
        secondary = f"""## راهنمای خرید {title}
خرید هوشمندانه {keyword} فقط به مقایسه قیمت خلاصه نمی‌شود؛ باید کاربرد، کیفیت و هزینه نگهداری را کنار هم بسنجید. این راهنما گام‌به‌گام به شما کمک می‌کند انتخاب درستی داشته باشید.

### گام اول: نیاز خود را دقیق مشخص کنید
پیش از هر چیز بنویسید قرار است از {keyword} برای چه کاری استفاده کنید. کاربری روزمره، کار حرفه‌ای و استفاده سنگین هرکدام معیارهای متفاوتی دارند و انتخاب بر اساس نیاز واقعی، بهترین راه برای صرفه‌جویی در هزینه است.

### گام دوم: بودجه‌بندی هوشمندانه به تومان
محدوده بودجه خود را مشخص کنید و گزینه‌های میانی را با پرچم‌داران مقایسه کنید. در بسیاری از موارد، گزینه‌های میان‌رده بیشترین ارزش خرید را نسبت به قیمت تومان ارائه می‌دهند.

### گام سوم: گارانتی، اصالت کالا و خدمات پس از فروش
هنگام خرید به گارانتی معتبر، اصالت کالا و پشتیبانی فروشنده توجه کنید. خرید از فروشگاه تخصصی رایا جور با قیمت شفاف و ضمانت اصالت، خیال شما را از این موارد راحت می‌کند.

### چک‌لیست نهایی خرید
- تطابق مشخصات فنی با نیاز اصلی شما
- مقایسه قیمت تومان و ارزش کلی گزینه‌ها
- بررسی گارانتی و وضعیت موجودی
- اطمینان از سازگاری با تجهیزات فعلی"""
        return primary, secondary

    # blog
    context_block = (
        "### محصولات مرتبط برای مطالعه بیشتر\n"
        + "\n".join(f"- {line}" for line in context_lines[:5])
        + "\n"
        if context_lines
        else ""
    )
    primary = f"""## {title}
دنیای سخت‌افزار و تجهیزات دیجیتال پر از گزینه‌های متنوع است و انتخاب آگاهانه نیازمند شناخت درست از نیازها و مشخصات فنی است. در این مقاله درباره {keyword} در دسته {category} نکات کاربردی و تجربه‌های واقعی را به زبان ساده بررسی می‌کنیم.

### چرا شناخت {keyword} اهمیت دارد؟
انتخاب درست {keyword} نه‌تنها هزینه‌های غیرضروری را کاهش می‌دهد، بلکه تجربه استفاده روزمره را نیز بهتر می‌کند. بسیاری از خریداران بدون توجه به کاربرد واقعی، تنها بر اساس تبلیغات تصمیم می‌گیرند و بعد از خرید متوجه می‌شوند گزینه مناسب‌تری با قیمت منطقی‌تر وجود داشته است.

### نکات کلیدی انتخاب {keyword}
- نیاز و کاربرد اصلی خود را دقیق مشخص کنید
- مشخصات فنی را با بودجه تومان خود بسنجید و گزینه‌های میان‌رده را از دست ندهید
- به گارانتی معتبر و اصالت کالا توجه ویژه داشته باشید
- نظرات و مقایسه‌های تخصصی را مطالعه کنید

{context_block}
### اشتباهات رایج در خرید
یکی از رایج‌ترین اشتباهات، تمرکز صرف بر قیمت یا یک عدد در جدول مشخصات است. تعادل میان کیفیت، کارایی، دوام و بودجه معمولاً بهترین نتیجه را به همراه دارد. همچنین خرید از فروشگاه معتبر با قیمت شفاف تومان، ریسک خرید کالای بدون ضمانت را کاهش می‌دهد.

### جمع‌بندی
امیدواریم این راهنما به شما در تصمیم‌گیری بهتر درباره {keyword} کمک کرده باشد. اگر قصد خرید دارید، می‌توانید محصولات مرتبط را در فروشگاه تخصصی رایا جور با قیمت لحظه‌ای تومان بررسی و مقایسه کنید."""
    return primary, None


def _mock_faqs(content_type: str, title: str, keyword: str, category: str) -> list[FAQSuggestion]:
    if content_type == "product":
        return [
            FAQSuggestion(
                question=f"آیا {title} اصل است و گارانتی دارد؟",
                answer=f"بله، {title} با ضمانت اصالت کالا و گارانتی معتبر در رایا جور عرضه می‌شود و جزئیات گارانتی در صفحه محصول درج شده است.",
            ),
            FAQSuggestion(
                question=f"قیمت {keyword} چطور محاسبه و به‌روزرسانی می‌شود؟",
                answer="قیمت‌ها به تومان و به‌صورت لحظه‌ای از واریانت‌های فعال محصول به‌روزرسانی می‌شوند؛ با انتخاب هر واریانت قیمت دقیق آن نمایش داده می‌شود.",
            ),
            FAQSuggestion(
                question=f"آیا {title} برای خرید اقساطی یا همکاری سازمانی مناسب است؟",
                answer="برای شرایط همکاری سازمانی و خرید عمده می‌توانید با پشتیبانی رایا جور تماس بگیرید تا بهترین گزینه و قیمت برای شما بررسی شود.",
            ),
        ]
    if content_type == "best_of":
        return [
            FAQSuggestion(
                question=f"بهترین {keyword} برای بودجه‌های مختلف کدام است؟",
                answer="در این راهنما گزینه‌های اقتصادی، میان‌رده و پرچم‌دار بررسی شده‌اند تا متناسب با بودجه تومان خود بهترین انتخاب را داشته باشید.",
            ),
            FAQSuggestion(
                question="قیمت‌های این صفحه به‌روز هستند؟",
                answer="بله، قیمت و وضعیت موجودی همه گزینه‌ها به‌صورت لحظه‌ای از پایگاه داده فروشگاه خوانده می‌شود و همیشه به‌روز است.",
            ),
            FAQSuggestion(
                question="چطور بین گزینه‌های این فهرست انتخاب کنم؟",
                answer="ابتدا نیاز اصلی و بودجه خود را مشخص کنید، سپس جدول مزایا و معایب هر گزینه را با هم مقایسه کنید؛ در پایان، گزینه‌ای که بیشترین تطابق را با نیاز شما دارد انتخاب کنید.",
            ),
        ]
    return [
        FAQSuggestion(
            question=f"آیا این مقاله برای انتخاب {keyword} کافی است؟",
            answer="این مقاله نکات اصلی و کاربردی را پوشش می‌دهد و به شما کمک می‌کند دید کلی و درستی نسبت به گزینه‌ها پیدا کنید؛ برای مقایسه دقیق‌تر می‌توانید از صفحات محصولات مرتبط نیز استفاده کنید.",
        ),
        FAQSuggestion(
            question="برای خرید سخت‌افزار حتماً باید از فروشگاه معتبر خرید کنیم؟",
            answer="بله، خرید از فروشگاه تخصصی با قیمت شفاف تومان، گارانتی معتبر و خدمات پس از فروش، ریسک خرید کالای بدون ضمانت را تا حد زیادی کاهش می‌دهد.",
        ),
        FAQSuggestion(
            question="چه نکته‌ای در بودجه‌بندی خرید بیشترین اهمیت را دارد؟",
            answer="مشخص کردن نیاز واقعی پیش از تعیین بودجه مهم‌ترین قدم است؛ گاهی یک گزینه میان‌رده با کیفیت مناسب، ارزش خرید بیشتری نسبت به گران‌ترین گزینه دارد.",
        ),
    ]


def _mock_notes(content_type: str, keyword: str) -> list[str]:
    notes = [
        f"کلمه کلیدی «{keyword}» را در عنوان متا، اولین H2 و پاراگراف نخست متن به‌کار ببرید.",
        "عنوان متا را بین ۵۰ تا ۶۰ کاراکتر و توضیحات متا را بین ۱۴۰ تا ۱۵۵ کاراکتر نگه دارید.",
        "برای تقویت لینک‌سازی داخلی، از صفحات مرتبط و محصولات مکمل در متن لینک بدهید.",
        "برای تصاویر محصول از متن جایگزین (alt) توصیفی فارسی و فشرده‌سازی تصاویر استفاده کنید.",
    ]
    if content_type == "best_of":
        notes.insert(
            2,
            "در بخش پرسش‌های متداول به سؤالات واقعی کاربران پاسخ کامل بدهید تا شانس نمایش در نتایج غنی گوگل بیشتر شود.",
        )
    elif content_type == "product":
        notes.insert(
            2,
            "مشخصات فنی و مزایا را در قالب فهرست کوتاه بنویسید تا هم کاربر و هم موتور جست‌وجو بهتر درک کنند.",
        )
    else:
        notes.insert(
            2,
            "در پایان مقاله به محصولات مرتبط فروشگاه لینک دهید تا قصد خرید کاربر به تبدیل هدایت شود.",
        )
    return notes[:4]


def _build_mock_result(
    *,
    content_type: str,
    title: str,
    current_slug: str,
    primary_markdown: str,
    secondary_markdown: str,
    category_name: str,
    extra_context: str,
    focus_keyword: str,
    provider_info: str = MOCK_PROVIDER_NO_KEY,
    warning: str | None = MOCK_ACTIVATION_BANNER,
) -> SEOOptimizationResult:
    keyword = focus_keyword.strip() or title
    category = category_name.strip() or "سخت‌افزار و لوازم دیجیتال"

    if content_type == "product":
        meta_title = _fit_meta_title([f"خرید {title}", "قیمت و مشخصات", "رایا جور"])
        primary_sentence = (
            f"{title} را با قیمت لحظه‌ای تومان، مشخصات کامل و گارانتی معتبر از "
            "فروشگاه تخصصی سخت‌افزار رایا جور خریداری کنید."
        )
        extras = [
            f"بررسی تخصصی {keyword} در دسته {category}.",
            "ارسال سریع، اصالت کالا و پشتیبانی خرید.",
        ]
    elif content_type == "best_of":
        meta_title = _fit_meta_title([title, "راهنمای خرید و مقایسه", "رایا جور"])
        primary_sentence = (
            f"در این راهنمای خرید، {title} را با مقایسه مشخصات، مزایا و معایب و قیمت "
            "لحظه‌ای تومان بررسی می‌کنیم تا انتخابی مطمئن داشته باشید."
        )
        extras = [
            f"مقایسه بهترین گزینه‌های {category} در رایا جور.",
            "به‌روزرسانی لحظه‌ای قیمت و موجودی.",
        ]
    else:
        meta_title = _fit_meta_title([title, "راهنمای کاربردی", "رایا جور"])
        primary_sentence = (
            f"در این مقاله کاربردی درباره {title}، نکات مهم انتخاب و خرید تجهیزات "
            "کامپیوتری را ساده و دقیق یاد می‌گیرید و هوشمندانه‌تر تصمیم می‌گیرید."
        )
        extras = [
            f"راهنمای کاربردی {keyword} برای کاربران ایرانی.",
            "بررسی نکات کلیدی خرید از رایا جور.",
        ]
    meta_description = _fit_meta_description(primary_sentence, extras)
    improved_markdown, mock_secondary = _mock_markdown(
        content_type=content_type,
        title=title,
        category_name=category_name,
        extra_context=extra_context,
        focus_keyword=focus_keyword,
    )
    # Preserve non-empty existing secondary markdown for Best-Of when the mock writer has its own.
    if content_type == "best_of" and secondary_markdown.strip():
        mock_secondary = mock_secondary or secondary_markdown.strip()
    return SEOOptimizationResult(
        meta_title=meta_title,
        meta_description=meta_description,
        suggested_slug=_slug_from_input(title, current_slug, focus_keyword, content_type),
        improved_markdown=improved_markdown,
        secondary_markdown=mock_secondary,
        faq_suggestions=_mock_faqs(content_type, title, keyword, category),
        seo_notes=_mock_notes(content_type, keyword),
        source="mock",
        provider_info=provider_info,
        warning=warning,
    )


# ---------------------------------------------------------------------------
# Live LLM call
# ---------------------------------------------------------------------------
def _is_response_format_error(exc: Exception) -> bool:
    status_code = getattr(exc, "status_code", None)
    text = str(exc).lower()
    if any(
        token in text
        for token in (
            "response_format",
            "json_object",
            "response format",
            "json mode",
            "unsupported parameter",
            "extra inputs are not permitted",
        )
    ):
        return True
    return status_code in (400, 422)


def _call_llm(
    *,
    content_type: str,
    title: str,
    current_slug: str,
    primary_markdown: str,
    secondary_markdown: str,
    category_name: str,
    extra_context: str,
    focus_keyword: str,
    config: dict[str, Any],
) -> dict[str, Any]:
    from openai import OpenAI  # imported lazily so mock mode never requires network/client init

    client = OpenAI(
        api_key=config["api_key"],
        base_url=config["base_url"].rstrip("/"),
        timeout=config["timeout"],
        default_headers=config["headers"] or None,
    )
    messages = [
        {"role": "system", "content": _build_system_prompt(content_type)},
        {
            "role": "user",
            "content": _build_user_prompt(
                content_type=content_type,
                title=title,
                current_slug=current_slug,
                primary_markdown=primary_markdown,
                secondary_markdown=secondary_markdown,
                category_name=category_name,
                extra_context=extra_context,
                focus_keyword=focus_keyword,
            ),
        },
    ]
    base_kwargs: dict[str, Any] = {
        "model": config["model"],
        "messages": messages,
        "temperature": 0.4,
    }
    try:
        response = client.chat.completions.create(
            **base_kwargs, response_format={"type": "json_object"}
        )
    except Exception as exc:
        if not _is_response_format_error(exc):
            raise
        # Some Iranian gateways / non-OpenAI models reject response_format; retry once without it.
        response = client.chat.completions.create(**base_kwargs)
    content = ""
    try:
        content = response.choices[0].message.content or ""
    except (AttributeError, IndexError, TypeError):
        content = ""
    if not content.strip():
        raise ValueError("پاسخ خالی از مدل دریافت شد")
    return _extract_json_object(content)


def optimize_content_seo(
    content_type: Literal["product", "best_of", "blog"],
    title: str,
    current_slug: str,
    primary_markdown: str,
    secondary_markdown: str = "",
    category_name: str = "",
    extra_context: str = "",
    focus_keyword: str = "",
) -> SEOOptimizationResult:
    """Generate optimized Persian SEO metadata & Markdown with safe fallback."""
    title = (title or "").strip() or "بدون عنوان"
    config = get_llm_config()

    if not config["is_live"]:
        return _build_mock_result(
            content_type=content_type,
            title=title,
            current_slug=current_slug,
            primary_markdown=primary_markdown,
            secondary_markdown=secondary_markdown,
            category_name=category_name,
            extra_context=extra_context,
            focus_keyword=focus_keyword,
        )

    mock_session = {
        "content_type": content_type,
        "title": title,
        "current_slug": current_slug,
        "primary_markdown": primary_markdown,
        "secondary_markdown": secondary_markdown,
        "category_name": category_name,
        "extra_context": extra_context,
        "focus_keyword": focus_keyword,
    }
    try:
        data = _call_llm(
            **mock_session,
            config=config,
        )
        keyword = focus_keyword.strip() or title
        category = category_name.strip() or "سخت‌افزار"
        fallback = _build_mock_result(**mock_session)
        suggested_slug = clean_ascii_slug(data.get("suggested_slug", "")) or fallback.suggested_slug
        cleaned_improved = str(data.get("improved_markdown", "") or "").strip()
        if not cleaned_improved:
            cleaned_improved = fallback.improved_markdown
        raw_secondary = data.get("secondary_markdown")
        secondary: str | None = None
        if content_type == "best_of":
            cleaned_secondary = str(raw_secondary or "").strip()
            secondary = cleaned_secondary or fallback.secondary_markdown
        return SEOOptimizationResult(
            meta_title=_clean_meta_title(data.get("meta_title", ""), fallback.meta_title),
            meta_description=_clean_meta_description(
                data.get("meta_description", ""), fallback.meta_description
            ),
            suggested_slug=suggested_slug,
            improved_markdown=cleaned_improved,
            secondary_markdown=secondary,
            faq_suggestions=_parse_faqs(
                data.get("faq_suggestions"),
                _mock_faqs(content_type, title, keyword, category),
            ),
            seo_notes=_parse_notes(
                data.get("seo_notes"), _mock_notes(content_type, keyword)
            ),
            source="llm",
            provider_info=f"{config['model']} @ {config['host']}",
            warning=None,
        )
    except Exception as exc:
        reason = str(exc).strip().replace("\n", " ")
        if len(reason) > 240:
            reason = reason[:240] + "…"
        warning = (
            "اتصال به سرویس هوش مصنوعی ناموفق بود؛ پیشنهادهای آزمایشی (Mock) نمایش داده "
            f"می‌شوند. دلیل خطا: {reason or 'خطای نامشخص'}"
        )
        return _build_mock_result(
            **mock_session,
            provider_info="حالت آزمایشی (Mock) - خطا در فراخوانی مدل زنده",
            warning=warning,
        )
