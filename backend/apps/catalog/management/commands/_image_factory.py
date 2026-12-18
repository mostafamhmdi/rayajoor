"""Pillow-powered placeholder image generator for Raya Joor seed data."""

from __future__ import annotations

from pathlib import Path

from django.conf import settings
from PIL import Image, ImageColor, ImageDraw, ImageFont

CANVAS = "#F8FAFC"
SURFACE = "#FFFFFF"
BORDER = "#E2E8F0"
INK = "#0F172A"
MUTED = "#475569"
COBALT = "#2563EB"
COBALT_DARK = "#1D4ED8"
CYAN = "#06B6D4"
EMERALD = "#10B981"
ORANGE = "#F97316"
AMBER = "#FBBF24"

CATEGORY_ACCENT = {
    "monitors": COBALT,
    "storage": CYAN,
    "ram": ORANGE,
    "printers": EMERALD,
}


def _rgb(hex_color: str) -> tuple[int, int, int]:
    return ImageColor.getrgb(hex_color)


def _rgba(hex_color: str, alpha: int) -> tuple[int, int, int, int]:
    r, g, b = _rgb(hex_color)
    return (r, g, b, alpha)


def _load_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
        if bold
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
        if bold
        else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for candidate in candidates:
        try:
            return ImageFont.truetype(candidate, size=size)
        except OSError:
            continue
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def _new_canvas(width: int, height: int) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    image = Image.new("RGB", (width, height), _rgb(CANVAS))
    draw = ImageDraw.Draw(image)

    grid_color = _rgb("#E8EEF6")
    for x in range(0, width, 48):
        draw.line([(x, 0), (x, height)], fill=grid_color, width=1)
    for y in range(0, height, 48):
        draw.line([(0, y), (width, y)], fill=grid_color, width=1)

    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    overlay_draw = ImageDraw.Draw(overlay)
    overlay_draw.ellipse(
        [width - 440, -240, width + 200, 400],
        fill=_rgba(CYAN, 30),
    )
    overlay_draw.ellipse(
        [-260, height - 340, 340, height + 240],
        fill=_rgba(COBALT, 26),
    )
    image = Image.alpha_composite(image.convert("RGBA"), overlay).convert("RGB")
    return image, ImageDraw.Draw(image)


def _draw_card(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int]) -> None:
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(
        [x0 + 8, y0 + 16, x1 + 8, y1 + 16],
        radius=40,
        fill=_rgb("#E7EDF6"),
    )
    draw.rounded_rectangle(box, radius=40, fill=_rgb(SURFACE), outline=_rgb(BORDER), width=2)


def _text_width(draw: ImageDraw.ImageDraw, text: str, font) -> float:
    return draw.textlength(text, font=font)


def _wrap_text(draw: ImageDraw.ImageDraw, text: str, font, max_width: float) -> list[str]:
    words = text.split()
    if not words:
        return []
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        candidate = f"{current} {word}"
        if _text_width(draw, candidate, font) <= max_width:
            current = candidate
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def _draw_pill(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    font,
    fill: str,
    text_fill: str,
) -> int:
    padding_x = 20
    padding_y = 11
    width = int(_text_width(draw, text, font)) + padding_x * 2
    height = int(getattr(font, "size", 20)) + padding_y * 2
    draw.rounded_rectangle(
        [x, y, x + width, y + height],
        radius=height // 2,
        fill=_rgb(fill),
    )
    draw.text((x + padding_x, y + padding_y - 2), text, font=font, fill=_rgb(text_fill))
    return width


def _draw_monitor(draw: ImageDraw.ImageDraw, cx: int, cy: int, accent: str) -> None:
    draw.rounded_rectangle([cx - 236, cy - 172, cx + 236, cy + 92], radius=24, fill=_rgb(INK))
    draw.rounded_rectangle([cx - 214, cy - 150, cx + 214, cy + 70], radius=14, fill=_rgb("#0B1220"))

    for index, color in enumerate([ORANGE, AMBER, EMERALD]):
        draw.ellipse(
            [cx - 194 + index * 24, cy - 136, cx - 182 + index * 24, cy - 124],
            fill=_rgb(color),
        )

    line_widths = [150, 250, 190, 280, 120, 220, 260, 170]
    line_colors = [accent, "#E2E8F0", "#94A3B8", EMERALD, "#E2E8F0", ORANGE, "#94A3B8", accent]
    y = cy - 102
    for index, (width, color) in enumerate(zip(line_widths, line_colors)):
        indent = 22 if index in (0, 4, 5) else 0
        draw.rounded_rectangle(
            [cx - 186 + indent, y, cx - 186 + indent + width, y + 10],
            radius=5,
            fill=_rgb(color),
        )
        y += 22

    draw.rounded_rectangle([cx - 28, cy + 92, cx + 28, cy + 146], radius=8, fill=_rgb("#CBD5E1"))
    draw.rounded_rectangle([cx - 130, cy + 140, cx + 130, cy + 162], radius=12, fill=_rgb("#94A3B8"))


def _draw_ssd(draw: ImageDraw.ImageDraw, cx: int, cy: int, accent: str) -> None:
    draw.rounded_rectangle([cx - 190, cy - 136, cx + 270, cy + 124], radius=26, fill=_rgb("#E2E8F0"))
    draw.rounded_rectangle([cx - 250, cy - 170, cx + 210, cy + 110], radius=28, fill=_rgb(INK))

    draw.rounded_rectangle([cx - 212, cy - 132, cx + 172, cy + 72], radius=18, fill=_rgb(SURFACE))
    draw.rounded_rectangle([cx - 190, cy - 112, cx - 70, cy - 96], radius=7, fill=_rgb(accent))

    big_font = _load_font(54, bold=True)
    small_font = _load_font(20, bold=True)
    draw.text((cx - 190, cy - 78), "SSD", font=big_font, fill=_rgb(INK))
    draw.text((cx - 190, cy + 8), "SOLID STATE DRIVE", font=small_font, fill=_rgb(MUTED))

    draw.rounded_rectangle([cx - 12, cy + 28, cx + 148, cy + 52], radius=8, fill=_rgb("#E2E8F0"))
    draw.rounded_rectangle([cx - 12, cy + 28, cx + 64, cy + 52], radius=8, fill=_rgb(accent))

    draw.ellipse([cx + 150, cy + 84, cx + 178, cy + 112], fill=_rgb(accent))
    draw.rounded_rectangle([cx - 190, cy + 86, cx + 90, cy + 100], radius=6, fill=_rgb("#334155"))


def _draw_ram(draw: ImageDraw.ImageDraw, cx: int, cy: int, accent: str) -> None:
    sticks = [
        (44, -36, "#CBD5E1", "#94A3B8"),
        (0, 0, INK, "#1E293B"),
    ]
    for dx, dy, body, chip in sticks:
        x0, y0, x1, y1 = cx - 280 + dx, cy - 96 + dy, cx + 250 + dx, cy + 66 + dy
        draw.rounded_rectangle([x0, y0, x1, y1], radius=18, fill=_rgb(body))
        draw.rounded_rectangle([x0 + 26, y1 - 18, x1 - 26, y1 - 4], radius=5, fill=_rgb(AMBER))
        for index in range(5):
            chip_x = x0 + 40 + index * 90
            if chip_x + 58 > x1 - 34:
                break
            draw.rounded_rectangle(
                [chip_x, y0 + 24, chip_x + 58, y1 - 38],
                radius=9,
                fill=_rgb(chip),
            )
            highlight = accent if index % 2 == 0 else CYAN
            draw.rounded_rectangle(
                [chip_x + 10, y0 + 38, chip_x + 48, y0 + 48],
                radius=4,
                fill=_rgb(highlight),
            )


def _draw_printer(draw: ImageDraw.ImageDraw, cx: int, cy: int, accent: str) -> None:
    draw.rounded_rectangle(
        [cx - 120, cy - 182, cx + 120, cy - 62],
        radius=12,
        fill=_rgb(SURFACE),
        outline=_rgb(BORDER),
        width=3,
    )
    for index in range(3):
        draw.rounded_rectangle(
            [cx - 88, cy - 152 + index * 24, cx + 88 - index * 28, cy - 142 + index * 24],
            radius=5,
            fill=_rgb("#CBD5E1"),
        )

    draw.rounded_rectangle([cx - 230, cy - 82, cx + 230, cy + 120], radius=30, fill=_rgb(INK))
    draw.rounded_rectangle([cx - 192, cy - 42, cx + 110, cy + 28], radius=14, fill=_rgb("#1E293B"))
    draw.rounded_rectangle([cx + 136, cy - 42, cx + 192, cy - 16], radius=8, fill=_rgb(accent))
    draw.ellipse([cx + 156, cy - 2, cx + 174, cy + 16], fill=_rgb(EMERALD))

    draw.rounded_rectangle(
        [cx - 120, cy + 42, cx + 120, cy + 178],
        radius=12,
        fill=_rgb(SURFACE),
        outline=_rgb(BORDER),
        width=3,
    )
    for index in range(3):
        draw.rounded_rectangle(
            [cx - 86, cy + 70 + index * 26, cx + 86 - index * 34, cy + 80 + index * 26],
            radius=5,
            fill=_rgb(accent if index == 0 else "#CBD5E1"),
        )


def _draw_generic(draw: ImageDraw.ImageDraw, cx: int, cy: int, accent: str) -> None:
    draw.rounded_rectangle([cx - 170, cy - 170, cx + 40, cy + 40], radius=32, fill=_rgb(COBALT))
    draw.rounded_rectangle([cx - 40, cy - 40, cx + 170, cy + 170], radius=32, fill=_rgb(CYAN))
    draw.rounded_rectangle([cx - 80, cy - 80, cx + 80, cy + 80], radius=24, fill=_rgb(SURFACE))
    draw.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=_rgb(accent))


def _draw_illustration(
    draw: ImageDraw.ImageDraw,
    category_slug: str,
    cx: int,
    cy: int,
    accent: str,
) -> None:
    if category_slug == "monitors":
        _draw_monitor(draw, cx, cy, accent)
    elif category_slug == "storage":
        _draw_ssd(draw, cx, cy, accent)
    elif category_slug == "ram":
        _draw_ram(draw, cx, cy, accent)
    elif category_slug == "printers":
        _draw_printer(draw, cx, cy, accent)
    else:
        _draw_generic(draw, cx, cy, accent)


def _output_path(relative_path: str) -> Path:
    path = Path(settings.MEDIA_ROOT) / relative_path
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def _save(image: Image.Image, relative_path: str) -> str:
    path = _output_path(relative_path)
    if not (path.exists() and path.stat().st_size > 0):
        image.save(path, format="PNG")
    return relative_path


def generate_product_image(
    relative_path: str,
    *,
    brand: str,
    title: str,
    chips: list[str],
    category_slug: str,
    accent: str | None = None,
    kicker: str = "RAYA JOOR SELECT",
) -> str:
    """Create a 1200x900 light-tech product placeholder image."""
    image, draw = _new_canvas(1200, 900)
    _draw_card(draw, (56, 56, 1144, 844))
    color = accent or CATEGORY_ACCENT.get(category_slug, COBALT)

    kicker_font = _load_font(18, bold=True)
    brand_font = _load_font(24, bold=True)
    title_font = _load_font(46, bold=True)
    chip_font = _load_font(19, bold=True)

    _draw_pill(draw, 104, 104, kicker, kicker_font, color, "#FFFFFF")
    brand_width = _text_width(draw, brand, brand_font)
    draw.text(
        (1096 - brand_width, 108),
        brand,
        font=brand_font,
        fill=_rgb(INK),
    )

    _draw_illustration(draw, category_slug, 600, 396, color)

    title_lines = _wrap_text(draw, title, title_font, 980)[:2]
    y = 642
    for line in title_lines:
        draw.text((104, y), line, font=title_font, fill=_rgb(INK))
        y += 56

    if len(title_lines) < 2:
        y += 8
    x = 104
    for chip in chips[:3]:
        pill_width = _draw_pill(draw, x, 778, chip, chip_font, "#EEF2FF", INK)
        x += pill_width + 14
        if x > 960:
            break

    logo_font = _load_font(16, bold=True)
    logo = "RAYA JOOR"
    draw.text(
        (1096 - _text_width(draw, logo, logo_font), 800),
        logo,
        font=logo_font,
        fill=_rgb(MUTED),
    )
    return _save(image, relative_path)


def generate_cover_image(
    relative_path: str,
    *,
    kicker: str,
    title: str,
    subtitle: str,
    category_slug: str = "",
    accent: str | None = None,
) -> str:
    """Create a 1200x630 light-tech editorial cover image."""
    image, draw = _new_canvas(1200, 630)
    _draw_card(draw, (44, 44, 1156, 586))
    color = accent or CATEGORY_ACCENT.get(category_slug, COBALT)

    kicker_font = _load_font(18, bold=True)
    title_font = _load_font(54, bold=True)
    subtitle_font = _load_font(22, bold=False)
    footer_font = _load_font(18, bold=True)

    _draw_pill(draw, 92, 92, kicker, kicker_font, color, "#FFFFFF")

    title_lines = _wrap_text(draw, title, title_font, 460)[:3]
    y = 168
    for line in title_lines:
        draw.text((92, y), line, font=title_font, fill=_rgb(INK))
        y += 66

    y += 14
    for line in _wrap_text(draw, subtitle, subtitle_font, 440)[:2]:
        draw.text((92, y), line, font=subtitle_font, fill=_rgb(MUTED))
        y += 32

    accent_bar_y = 486
    draw.rounded_rectangle([92, accent_bar_y, 228, accent_bar_y + 10], radius=5, fill=_rgb(color))
    draw.rounded_rectangle([240, accent_bar_y, 300, accent_bar_y + 10], radius=5, fill=_rgb(CYAN))
    draw.rounded_rectangle([312, accent_bar_y, 344, accent_bar_y + 10], radius=5, fill=_rgb(ORANGE))

    footer = "RAYA JOOR"
    draw.text((92, 520), footer, font=footer_font, fill=_rgb(MUTED))

    draw.ellipse([680, 100, 1040, 460], fill=_rgb("#EEF4FF"))
    _draw_illustration(draw, category_slug, 850, 306, color)

    return _save(image, relative_path)
