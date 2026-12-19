"""Pillow-powered studio image generator for Raya Joor seed data."""

from __future__ import annotations

from pathlib import Path

from django.conf import settings
from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageFont

CANVAS = "#F8FAFC"
SURFACE = "#FFFFFF"
BORDER = "#DCE6F2"
INK = "#0F172A"
INK_SOFT = "#1E293B"
MUTED = "#475569"
COBALT = "#2563EB"
COBALT_DARK = "#1D4ED8"
CYAN = "#06B6D4"
EMERALD = "#10B981"
ORANGE = "#F97316"
AMBER = "#FBBF24"
GOLD = "#F2C14E"
PURPLE = "#8B5CF6"

CATEGORY_ACCENT = {
    "monitors": COBALT,
    "storage": CYAN,
    "ram": ORANGE,
    "printers": EMERALD,
}


# ---------------------------------------------------------------------------
# Color / font helpers
# ---------------------------------------------------------------------------
def _rgb(hex_color: str) -> tuple[int, int, int]:
    return ImageColor.getrgb(hex_color)


def _rgba(hex_color: str, alpha: int) -> tuple[int, int, int, int]:
    r, g, b = _rgb(hex_color)
    return (r, g, b, alpha)


def _mix(
    first: tuple[int, int, int], second: tuple[int, int, int], t: float
) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return tuple(int(round(first[i] + (second[i] - first[i]) * t)) for i in range(3))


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


def _text_width(draw: ImageDraw.ImageDraw, text: str, font) -> float:
    try:
        return float(draw.textlength(text, font=font))
    except Exception:
        bbox = draw.textbbox((0, 0), text, font=font)
        return float(bbox[2] - bbox[0])


def _truncate_text(
    draw: ImageDraw.ImageDraw, text: str, font, max_width: float
) -> str:
    text = (text or "").strip()
    if not text or _text_width(draw, text, font) <= max_width:
        return text
    suffix = "..."
    trimmed = text
    while trimmed and _text_width(draw, trimmed + suffix, font) > max_width:
        trimmed = trimmed[:-1]
    return (trimmed.rstrip() + suffix) if trimmed else ""


def _wrap_text(
    draw: ImageDraw.ImageDraw, text: str, font, max_width: float
) -> list[str]:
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


# ---------------------------------------------------------------------------
# Backdrop / compositing helpers
# ---------------------------------------------------------------------------
def _vertical_gradient(
    size: tuple[int, int], top_hex: str, bottom_hex: str
) -> Image.Image:
    width, height = size
    top = _rgb(top_hex)
    bottom = _rgb(bottom_hex)
    strip = Image.new("RGB", (1, max(1, height)))
    pixels = strip.load()
    for y in range(height):
        pixels[0, y] = _mix(top, bottom, y / max(1, height - 1))
    resample = getattr(Image, "Resampling", Image).BILINEAR
    return strip.resize((width, height), resample)


def _studio_backdrop(width: int, height: int, accent: str) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    """Clean light-studio gradient backdrop with soft accent light and grid."""
    image = _vertical_gradient((width, height), "#FDFEFF", "#E6EDF7")

    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse(
        [int(width * 0.56), int(-height * 0.36), int(width * 1.22), int(height * 0.58)],
        fill=_rgba(accent, 42),
    )
    glow_draw.ellipse(
        [int(-width * 0.24), int(height * 0.52), int(width * 0.36), int(height * 1.28)],
        fill=_rgba(COBALT, 28),
    )
    glow_draw.ellipse(
        [int(width * 0.28), int(-height * 0.24), int(width * 0.72), int(height * 0.32)],
        fill=(255, 255, 255, 170),
    )
    blur_radius = max(36, width // 16)
    glow = glow.filter(ImageFilter.GaussianBlur(radius=blur_radius))
    image = Image.alpha_composite(image.convert("RGBA"), glow).convert("RGB")

    grid = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    grid_draw = ImageDraw.Draw(grid)
    step = 56
    grid_color = (255, 255, 255, 95)
    soft_line = (203, 213, 225, 48)
    for x in range(0, width + 1, step):
        grid_draw.line([(x, 0), (x, height)], fill=soft_line, width=1)
    for y in range(0, height + 1, step):
        grid_draw.line([(0, y), (width, y)], fill=soft_line, width=1)
    # subtle central studio sweep highlight
    grid_draw.polygon(
        [
            (int(width * 0.18), 0),
            (int(width * 0.42), 0),
            (int(width * 0.30), height),
            (int(width * 0.04), height),
        ],
        fill=grid_color,
    )
    grid = grid.filter(ImageFilter.GaussianBlur(radius=18))
    image = Image.alpha_composite(image.convert("RGBA"), grid).convert("RGB")
    return image, ImageDraw.Draw(image)


def _add_floor_shadow(
    image: Image.Image, cx: int, cy: int, rx: int, ry: int, alpha: int = 58
) -> Image.Image:
    layer = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(15, 23, 42, alpha))
    layer = layer.filter(ImageFilter.GaussianBlur(radius=max(14, ry // 2)))
    return Image.alpha_composite(image.convert("RGBA"), layer).convert("RGB")


def _paste_rounded_gradient(
    image: Image.Image,
    box: tuple[int, int, int, int],
    radius: int,
    top_hex: str,
    bottom_hex: str,
) -> Image.Image:
    x0, y0, x1, y1 = (int(value) for value in box)
    width, height = x1 - x0, y1 - y0
    if width <= 2 or height <= 2:
        return image
    gradient = _vertical_gradient((width, height), top_hex, bottom_hex).convert("RGBA")
    mask = Image.new("L", (width, height), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, width - 1, height - 1], radius=radius, fill=255
    )
    layer = Image.new("RGBA", image.size, (0, 0, 0, 0))
    layer.paste(gradient, (x0, y0), mask)
    return Image.alpha_composite(image.convert("RGBA"), layer).convert("RGB")


def _draw_pill(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    font,
    fill: str,
    text_fill: str,
    *,
    outline: str | None = None,
    padding_x: int = 18,
    padding_y: int = 10,
    dot_color: str | None = None,
) -> int:
    bbox = draw.textbbox((0, 0), text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    dot_space = 18 if dot_color else 0
    box_w = int(text_w) + padding_x * 2 + dot_space
    box_h = int(text_h) + padding_y * 2
    draw.rounded_rectangle(
        [x, y, x + box_w, y + box_h],
        radius=box_h // 2,
        fill=_rgb(fill),
        outline=_rgb(outline) if outline else None,
        width=2 if outline else 0,
    )
    text_x = x + padding_x + dot_space
    if dot_color:
        center_y = y + box_h // 2
        dot_r = 5
        draw.ellipse(
            [x + padding_x, center_y - dot_r, x + padding_x + dot_r * 2, center_y + dot_r],
            fill=_rgb(dot_color),
        )
    draw.text(
        (text_x - bbox[0], y + padding_y - bbox[1]),
        text,
        font=font,
        fill=_rgb(text_fill),
    )
    return box_w


# ---------------------------------------------------------------------------
# Hardware silhouettes (crisp vector-style illustrations)
# ---------------------------------------------------------------------------
def _draw_monitor(
    image: Image.Image,
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    accent: str,
) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    # Stand base + neck
    draw.rounded_rectangle(
        [cx - 168, cy + 186, cx + 168, cy + 218],
        radius=18,
        fill=_rgb("#CBD5E1"),
        outline=_rgb("#94A3B8"),
        width=2,
    )
    draw.rounded_rectangle(
        [cx - 152, cy + 188, cx + 152, cy + 198],
        radius=6,
        fill=_rgb("#E2E8F0"),
    )
    draw.rounded_rectangle(
        [cx - 36, cy + 96, cx + 36, cy + 200],
        radius=14,
        fill=_rgb("#334155"),
    )
    draw.rounded_rectangle(
        [cx - 24, cy + 100, cx - 12, cy + 194],
        radius=6,
        fill=_rgb("#64748B"),
    )

    # Outer bezel
    draw.rounded_rectangle(
        [cx - 262, cy - 192, cx + 262, cy + 108],
        radius=24,
        fill=_rgb(INK),
        outline=_rgb("#334155"),
        width=3,
    )
    # Inner screen with deep studio gradient
    screen_box = (cx - 246, cy - 176, cx + 246, cy + 84)
    image = _paste_rounded_gradient(image, screen_box, 15, "#12294B", "#081120")
    draw = ImageDraw.Draw(image)

    # Screen UI: browser toolbar
    for index, color in enumerate([ORANGE, AMBER, EMERALD]):
        dot_x = cx - 214 + index * 20
        draw.ellipse([dot_x, cy - 158, dot_x + 11, cy - 147], fill=_rgb(color))
    draw.rounded_rectangle(
        [cx + 104, cy - 164, cx + 208, cy - 144],
        radius=10,
        fill=_rgb("#1B365D"),
    )
    draw.rounded_rectangle(
        [cx - 216, cy - 140, cx + 216, cy - 137],
        radius=2,
        fill=_rgb("#1B365D"),
    )

    # Sidebar panel
    draw.rounded_rectangle(
        [cx - 210, cy - 122, cx - 106, cy + 52],
        radius=13,
        fill=_rgb("#0E2038"),
        outline=_rgb("#1E3A5F"),
        width=2,
    )
    draw.rounded_rectangle(
        [cx - 198, cy - 104, cx - 130, cy - 88],
        radius=8,
        fill=_rgb(accent),
    )
    for offset, line_w in enumerate([74, 58, 66]):
        y = cy - 68 + offset * 24
        draw.rounded_rectangle(
            [cx - 198, y, cx - 198 + line_w, y + 8],
            radius=4,
            fill=_rgb("#33557F"),
        )

    # Main editor panel
    draw.rounded_rectangle(
        [cx - 90, cy - 122, cx + 210, cy + 52],
        radius=13,
        fill=_rgb("#0B1A30"),
        outline=_rgb("#1E3A5F"),
        width=2,
    )
    code_lines = [
        (185, accent),
        (150, "#CBD5E1"),
        (222, "#64748B"),
        (128, CYAN),
        (196, "#94A3B8"),
        (96, EMERALD),
    ]
    for offset, (line_w, color) in enumerate(code_lines):
        y = cy - 100 + offset * 23
        indent = 22 if offset in (1, 2, 4) else 0
        draw.rounded_rectangle(
            [cx - 72 + indent, y, cx - 72 + indent + line_w, y + 9],
            radius=5,
            fill=_rgb(color),
        )

    # Ambient screen glow + chin LED
    draw.rounded_rectangle(
        [cx - 30, cy + 90, cx + 30, cy + 96],
        radius=3,
        fill=_rgb("#334155"),
    )
    draw.ellipse([cx - 4, cy + 96, cx + 4, cy + 104], fill=_rgb(accent))
    return image, draw


def _draw_ssd(
    image: Image.Image,
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    accent: str,
    brand: str = "",
    title: str = "",
) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    # Main M.2 PCB
    draw.rounded_rectangle(
        [cx - 302, cy - 88, cx + 302, cy + 88],
        radius=18,
        fill=_rgb("#0B1220"),
        outline=_rgb("#334155"),
        width=3,
    )
    draw.rounded_rectangle(
        [cx - 284, cy - 78, cx + 284, cy - 68],
        radius=5,
        fill=_rgb("#1E293B"),
    )

    # Mounting notch (left end)
    draw.ellipse(
        [cx - 286, cy - 17, cx - 254, cy + 17],
        fill=_rgb("#E8EEF6"),
        outline=_rgb("#94A3B8"),
        width=3,
    )
    draw.arc(
        [cx - 272, cy - 8, cx - 268, cy + 8],
        start=90,
        end=270,
        fill=_rgb("#64748B"),
        width=2,
    )

    # Gold edge connector (right end) with keying notch
    draw.rounded_rectangle(
        [cx + 252, cy - 66, cx + 300, cy + 66],
        radius=10,
        fill=_rgb("#0F1B2E"),
        outline=_rgb("#1E293B"),
        width=2,
    )
    pin_index = 0
    for y in range(cy - 56, cy + 58, 9):
        if cy - 5 <= y <= cy + 6:
            continue
        pin_w = 34 if pin_index % 2 == 0 else 30
        draw.rounded_rectangle(
            [cx + 300 - pin_w, y, cx + 298, y + 4],
            radius=2,
            fill=_rgb(GOLD),
        )
        pin_index += 1

    # Internal components right of the label
    draw.rounded_rectangle(
        [cx + 176, cy - 62, cx + 242, cy - 8],
        radius=7,
        fill=_rgb("#1E293B"),
        outline=_rgb("#475569"),
        width=2,
    )
    draw.rounded_rectangle(
        [cx + 186, cy - 52, cx + 226, cy - 18],
        radius=4,
        fill=_rgb("#0F172A"),
    )
    draw.rounded_rectangle(
        [cx + 176, cy + 4, cx + 242, cy + 58],
        radius=7,
        fill=_rgb("#111827"),
        outline=_rgb("#334155"),
        width=2,
    )
    draw.rounded_rectangle(
        [cx + 188, cy + 16, cx + 230, cy + 24],
        radius=4,
        fill=_rgb(accent),
    )
    draw.rounded_rectangle(
        [cx + 188, cy + 34, cx + 214, cy + 40],
        radius=3,
        fill=_rgb("#475569"),
    )
    for index in range(4):
        dot_x = cx + 180 + index * 15
        draw.ellipse([dot_x, cy + 68, dot_x + 6, cy + 74], fill=_rgb("#64748B"))

    # Label sticker
    draw.rounded_rectangle(
        [cx - 236, cy - 64, cx + 164, cy + 62],
        radius=12,
        fill=_rgb(SURFACE),
        outline=_rgb("#CBD5E1"),
        width=2,
    )
    draw.rounded_rectangle(
        [cx - 224, cy - 50, cx - 213, cy + 48],
        radius=5,
        fill=_rgb(accent),
    )
    brand_font = _load_font(28, bold=True)
    sub_font = _load_font(12, bold=True)
    model_font = _load_font(18, bold=True)

    draw.text(
        (cx - 198, cy - 52),
        _truncate_text(draw, brand or "NVMe SSD", brand_font, 320),
        font=brand_font,
        fill=_rgb(INK),
    )
    draw.text(
        (cx - 197, cy - 14),
        "NVMe M.2 SOLID STATE DRIVE",
        font=sub_font,
        fill=_rgb(MUTED),
    )
    model_label = _truncate_text(
        draw, title or "PCIe Gen4 NVMe", model_font, 330
    )
    draw.text((cx - 198, cy + 18), model_label, font=model_font, fill=_rgb(INK_SOFT))

    # Tiny accent speed marks on label bottom
    for index, color in enumerate([accent, CYAN, COBALT]):
        bar_x = cx - 198 + index * 54
        draw.rounded_rectangle(
            [bar_x, cy + 46, bar_x + 40, cy + 51], radius=3, fill=_rgb(color)
        )

    # Soft top glow strip
    draw.rounded_rectangle(
        [cx - 250, cy - 98, cx + 180, cy - 92],
        radius=3,
        fill=_rgb(accent),
    )
    return image, draw


def _draw_ram_module(
    draw: ImageDraw.ImageDraw,
    x0: int,
    y0: int,
    x1: int,
    y1: int,
    *,
    body: str,
    body_highlight: str,
    accent: str,
    muted: bool,
    brand: str = "",
    label_text: str = "",
) -> None:
    # RGB diffuser bar along the top
    bar_box = [x0 + 16, y0 - 15, x1 - 16, y0 + 9]
    draw.rounded_rectangle(bar_box, radius=10, fill=_rgb("#1E293B"))
    palette = [accent, CYAN, COBALT, PURPLE, accent, CYAN, COBALT]
    if muted:
        palette = ["#94A3B8", "#CBD5E1", "#94A3B8", "#CBD5E1", "#94A3B8", "#CBD5E1", "#94A3B8"]
    inner_left = x0 + 22
    inner_right = x1 - 22
    gap = 7
    segment_w = (inner_right - inner_left - gap * (len(palette) - 1)) / len(palette)
    for index, color in enumerate(palette):
        seg_x0 = int(inner_left + index * (segment_w + gap))
        seg_x1 = int(seg_x0 + segment_w)
        draw.rounded_rectangle(
            [seg_x0, y0 - 9, seg_x1, y0 + 3],
            radius=5,
            fill=_rgb(color),
        )

    # Heatsink body
    draw.rounded_rectangle(
        [x0, y0, x1, y1],
        radius=14,
        fill=_rgb(body),
        outline=_rgb(body_highlight),
        width=2,
    )

    # Heatsink fins
    fin_color = _rgb(body_highlight)
    for fin_x in range(x0 + 22, x1 - 20, 17):
        draw.rounded_rectangle(
            [fin_x, y0 + 20, fin_x + 4, y1 - 30], radius=2, fill=fin_color
        )

    # Central label plate (front module only)
    if not muted:
        plate_box = [x0 + 130, y0 + 24, x1 - 130, y1 - 34]
        draw.rounded_rectangle(
            plate_box,
            radius=9,
            fill=_rgb("#0B1220"),
            outline=_rgb("#334155"),
            width=2,
        )
        brand_font = _load_font(20, bold=True)
        sub_font = _load_font(11, bold=True)
        plate_cx = (plate_box[0] + plate_box[2]) // 2
        brand_text = _truncate_text(
            draw, brand or "RGB MEMORY", brand_font, plate_box[2] - plate_box[0] - 24
        )
        draw.text(
            (plate_cx - _text_width(draw, brand_text, brand_font) / 2, y0 + 34),
            brand_text,
            font=brand_font,
            fill=_rgb("#F8FAFC"),
        )
        sub_text = _truncate_text(
            draw, label_text or "RGB DDR5 MEMORY", sub_font, plate_box[2] - plate_box[0] - 24
        )
        draw.text(
            (plate_cx - _text_width(draw, sub_text, sub_font) / 2, y0 + 64),
            sub_text,
            font=sub_font,
            fill=_rgb(accent),
        )

    # Gold contact pins along the bottom edge with center key notch
    pin_y = y1 - 17
    draw.rounded_rectangle(
        [x0 + 18, pin_y - 3, x1 - 18, y1 - 1], radius=4, fill=_rgb("#050B18")
    )
    mid_x = (x0 + x1) // 2
    for pin_x in range(x0 + 28, x1 - 26, 9):
        if mid_x - 15 <= pin_x <= mid_x + 12:
            continue
        draw.rectangle(
            [pin_x, pin_y, pin_x + 4, y1 - 5],
            fill=_rgb(GOLD),
        )


def _draw_ram(
    image: Image.Image,
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    accent: str,
    brand: str = "",
    title: str = "",
) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    # Back module (brushed silver) offset up-right
    back_dx, back_dy = 30, -46
    _draw_ram_module(
        draw,
        cx - 264 + back_dx,
        cy - 56 + back_dy,
        cx + 264 + back_dx,
        cy + 58 + back_dy,
        body="#CBD5E1",
        body_highlight="#94A3B8",
        accent=accent,
        muted=True,
    )

    # Front module (matte dark aluminum)
    label = title or "RGB DDR5 MEMORY"
    _draw_ram_module(
        draw,
        cx - 274,
        cy - 34,
        cx + 274,
        cy + 88,
        body="#111827",
        body_highlight="#334155",
        accent=accent,
        muted=False,
        brand=brand,
        label_text=label,
    )

    # Accent LED dots on the front edge
    for index, color in enumerate([EMERALD, AMBER]):
        dot_x = cx - 246 + index * 18
        draw.ellipse([dot_x, cy + 60, dot_x + 8, cy + 68], fill=_rgb(color))
    return image, draw


def _draw_printer(
    image: Image.Image,
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    accent: str,
    brand: str = "",
) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    # Paper feed sheet (top, behind body)
    draw.rounded_rectangle(
        [cx - 104, cy - 214, cx + 104, cy - 84],
        radius=10,
        fill=_rgb(SURFACE),
        outline=_rgb("#CBD5E1"),
        width=3,
    )
    draw.rounded_rectangle(
        [cx - 78, cy - 190, cx + 38, cy - 182], radius=4, fill=_rgb(accent)
    )
    for index, line_w in enumerate([120, 148, 96]):
        y = cy - 164 + index * 24
        draw.rounded_rectangle(
            [cx - 78, y, cx - 78 + line_w, y + 8],
            radius=4,
            fill=_rgb("#CBD5E1"),
        )

    # Main printer body
    draw.rounded_rectangle(
        [cx - 252, cy - 100, cx + 252, cy + 114],
        radius=28,
        fill=_rgb(INK),
        outline=_rgb("#334155"),
        width=3,
    )
    # Top lid highlight
    draw.rounded_rectangle(
        [cx - 236, cy - 86, cx + 236, cy - 40],
        radius=18,
        fill=_rgb(INK_SOFT),
    )
    draw.rounded_rectangle(
        [cx - 214, cy - 78, cx - 112, cy - 65],
        radius=6,
        fill=_rgb(accent),
    )

    # Control panel (right)
    draw.rounded_rectangle(
        [cx + 92, cy - 82, cx + 218, cy - 46],
        radius=12,
        fill=_rgb("#0B1220"),
        outline=_rgb("#334155"),
        width=2,
    )
    draw.rounded_rectangle(
        [cx + 108, cy - 71, cx + 166, cy - 57],
        radius=4,
        fill=_rgb(accent),
    )
    draw.ellipse([cx + 180, cy - 69, cx + 192, cy - 57], fill=_rgb(EMERALD))
    draw.ellipse([cx + 200, cy - 69, cx + 212, cy - 57], fill=_rgb(AMBER))

    # Output slot
    draw.rounded_rectangle(
        [cx - 184, cy - 22, cx + 86, cy + 28],
        radius=13,
        fill=_rgb("#050B18"),
        outline=_rgb("#1E293B"),
        width=2,
    )

    # Front paper drawer
    draw.rounded_rectangle(
        [cx - 214, cy + 62, cx + 214, cy + 104],
        radius=14,
        fill=_rgb(INK_SOFT),
        outline=_rgb("#334155"),
        width=2,
    )
    draw.rounded_rectangle(
        [cx - 56, cy + 78, cx + 56, cy + 90],
        radius=6,
        fill=_rgb("#0B1220"),
    )
    draw.ellipse([cx - 190, cy + 78, cx - 180, cy + 88], fill=_rgb(accent))
    small_font = _load_font(12, bold=True)
    label = _truncate_text(draw, brand or "LASER PRINTER", small_font, 150)
    if label:
        draw.text(
            (cx + 188 - _text_width(draw, label, small_font), cy + 74),
            label,
            font=small_font,
            fill=_rgb("#CBD5E1"),
        )

    # Printed sheet emerging from the slot, falling in front of the drawer
    draw.rounded_rectangle(
        [cx - 154, cy + 10, cx + 58, cy + 146],
        radius=10,
        fill=_rgb(SURFACE),
        outline=_rgb("#CBD5E1"),
        width=3,
    )
    draw.rounded_rectangle(
        [cx - 128, cy + 36, cx - 24, cy + 44], radius=4, fill=_rgb(accent)
    )
    for index, line_w in enumerate([168, 142, 178, 110]):
        y = cy + 62 + index * 18
        draw.rounded_rectangle(
            [cx - 128, y, cx - 128 + line_w, y + 6],
            radius=3,
            fill=_rgb("#CBD5E1"),
        )
    return image, draw


def _draw_generic(
    image: Image.Image,
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    accent: str,
) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    draw.rounded_rectangle(
        [cx - 180, cy - 150, cx + 180, cy + 140],
        radius=34,
        fill=_rgb(INK),
        outline=_rgb("#334155"),
        width=3,
    )
    draw.rounded_rectangle(
        [cx - 142, cy - 112, cx + 142, cy + 102],
        radius=24,
        fill=_rgb("#1E293B"),
    )
    draw.rounded_rectangle(
        [cx - 96, cy - 62, cx + 96, cy - 12],
        radius=12,
        fill=_rgb(accent),
    )
    draw.rounded_rectangle(
        [cx - 96, cy + 8, cx + 28, cy + 22],
        radius=6,
        fill=_rgb("#64748B"),
    )
    draw.rounded_rectangle(
        [cx - 96, cy + 38, cx + 60, cy + 52],
        radius=6,
        fill=_rgb("#475569"),
    )
    draw.ellipse([cx + 58, cy + 70, cx + 86, cy + 98], fill=_rgb(accent))
    return image, draw


FLOOR_SPECS = {
    # category: (offset from silhouette center to floor contact, rx, ry)
    "monitors": (222, 228, 24),
    "storage": (100, 292, 22),
    "ram": (98, 288, 22),
    "printers": (150, 244, 24),
}


def _floor_shadow_for(
    image: Image.Image, category_slug: str, cx: int, cy: int, scale: float = 1.0
) -> Image.Image:
    offset_y, rx, ry = FLOOR_SPECS.get(category_slug, FLOOR_SPECS["monitors"])
    return _add_floor_shadow(
        image,
        cx,
        cy + int(offset_y * scale),
        int(rx * scale),
        max(14, int(ry * scale)),
        alpha=52 if category_slug == "storage" else 64,
    )


def _draw_illustration(
    image: Image.Image,
    category_slug: str,
    cx: int,
    cy: int,
    accent: str,
    *,
    brand: str = "",
    title: str = "",
) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    draw = ImageDraw.Draw(image)
    if category_slug == "monitors":
        return _draw_monitor(image, draw, cx, cy, accent)
    if category_slug == "storage":
        return _draw_ssd(image, draw, cx, cy, accent, brand=brand, title=title)
    if category_slug == "ram":
        return _draw_ram(image, draw, cx, cy, accent, brand=brand, title=title)
    if category_slug == "printers":
        return _draw_printer(image, draw, cx, cy, accent, brand=brand)
    return _draw_generic(image, draw, cx, cy, accent)


# ---------------------------------------------------------------------------
# Public generators
# ---------------------------------------------------------------------------
def _output_path(relative_path: str) -> Path:
    path = Path(settings.MEDIA_ROOT) / relative_path
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def _save(image: Image.Image, relative_path: str) -> str:
    """Always write the generated asset so artwork upgrades are applied."""
    path = _output_path(relative_path)
    image.save(path, format="PNG", optimize=True)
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
    """Create a crisp 1200x900 light-studio product visual."""
    color = accent or CATEGORY_ACCENT.get(category_slug, COBALT)
    image, draw = _studio_backdrop(1200, 900, color)

    # Soft floor shadow under the hardware silhouette
    image = _floor_shadow_for(image, category_slug, 600, 372)
    draw = ImageDraw.Draw(image)

    # Subtle inset studio frame
    draw.rounded_rectangle(
        [26, 26, 1174, 874],
        radius=38,
        outline=_rgb(BORDER),
        width=2,
    )

    # Header badges: brand pill (left) + collection pill (right)
    brand_font = _load_font(21, bold=True)
    kicker_font = _load_font(13, bold=True)
    _draw_pill(
        draw,
        62,
        58,
        _truncate_text(draw, brand or "Raya Joor", brand_font, 240),
        brand_font,
        SURFACE,
        INK,
        outline=BORDER,
        dot_color=color,
        padding_x=16,
        padding_y=11,
    )
    kicker_text = (kicker or "RAYA JOOR SELECT").upper()
    kicker_width = int(_text_width(draw, kicker_text, kicker_font)) + 34
    _draw_pill(
        draw,
        1136 - kicker_width,
        62,
        kicker_text,
        kicker_font,
        SURFACE,
        INK_SOFT,
        outline=BORDER,
        padding_x=17,
        padding_y=10,
        dot_color=color,
    )

    # Hardware illustration
    image, draw = _draw_illustration(
        image,
        category_slug,
        600,
        372,
        color,
        brand=brand,
        title=title,
    )

    # Bottom model title
    title_font = _load_font(40, bold=True)
    title_lines = _wrap_text(draw, title, title_font, 760)[:2]
    y = 678
    for line in title_lines:
        draw.text((64, y), line, font=title_font, fill=_rgb(INK))
        y += 50

    # Feature chips under the model title
    chip_font = _load_font(15, bold=True)
    chip_y = max(766, y + 6)
    chip_y = min(chip_y, 814)
    x = 64
    for chip in chips[:3]:
        chip_label = _truncate_text(draw, chip, chip_font, 230)
        if not chip_label:
            continue
        pill_width = _draw_pill(
            draw,
            x,
            chip_y,
            chip_label,
            chip_font,
            SURFACE,
            INK_SOFT,
            outline=BORDER,
            padding_x=15,
            padding_y=10,
            dot_color=color,
        )
        x += pill_width + 12
        if x > 850:
            break

    # Subtle footer wordmark
    logo_font = _load_font(15, bold=True)
    logo = "RAYA JOOR"
    draw.rounded_rectangle(
        [1006, 836, 1042, 842], radius=3, fill=_rgb(color)
    )
    draw.text(
        (1136 - _text_width(draw, logo, logo_font), 830),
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
    """Create a crisp 1200x630 light-studio editorial cover image."""
    color = accent or CATEGORY_ACCENT.get(category_slug, COBALT)
    image, draw = _studio_backdrop(1200, 630, color)

    # Bright frosted text panel on the left
    panel = Image.new("RGBA", image.size, (0, 0, 0, 0))
    panel_draw = ImageDraw.Draw(panel)
    panel_draw.rounded_rectangle(
        [44, 44, 640, 586],
        radius=34,
        fill=(255, 255, 255, 205),
        outline=(255, 255, 255, 245),
        width=2,
    )
    image = Image.alpha_composite(image.convert("RGBA"), panel).convert("RGB")
    draw = ImageDraw.Draw(image)

    # Illustration on the right with floor shadow (silhouette is drawn at 1:1)
    image = _floor_shadow_for(image, category_slug, 876, 292)
    image, draw = _draw_illustration(
        image,
        category_slug,
        876,
        292,
        color,
        brand="RAYA JOOR",
        title=title,
    )

    kicker_font = _load_font(14, bold=True)
    title_font = _load_font(50, bold=True)
    subtitle_font = _load_font(21, bold=False)
    footer_font = _load_font(16, bold=True)

    _draw_pill(
        draw,
        82,
        84,
        kicker.upper(),
        kicker_font,
        color,
        "#FFFFFF",
        padding_x=17,
        padding_y=10,
    )

    title_lines = _wrap_text(draw, title, title_font, 486)[:3]
    y = 156
    for line in title_lines:
        draw.text((84, y), line, font=title_font, fill=_rgb(INK))
        y += 60

    y += 12
    for line in _wrap_text(draw, subtitle, subtitle_font, 474)[:2]:
        draw.text((84, y), line, font=subtitle_font, fill=_rgb(MUTED))
        y += 30

    accent_bar_y = 500
    draw.rounded_rectangle(
        [84, accent_bar_y, 218, accent_bar_y + 9], radius=4, fill=_rgb(color)
    )
    draw.rounded_rectangle(
        [228, accent_bar_y, 284, accent_bar_y + 9], radius=4, fill=_rgb(CYAN)
    )
    draw.rounded_rectangle(
        [294, accent_bar_y, 326, accent_bar_y + 9], radius=4, fill=_rgb(ORANGE)
    )

    footer = "RAYA JOOR"
    logo_text = footer
    draw.text((84, 530), logo_text, font=footer_font, fill=_rgb(INK_SOFT))
    return _save(image, relative_path)
