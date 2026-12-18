"""Categories, brands and specification taxonomy for Raya Joor seed data."""

CATEGORIES = [
    {
        "slug": "monitors",
        "name": "مانیتور",
        "icon_name": "monitor",
        "display_order": 1,
        "description": "انواع مانیتور اداری، طراحی و گیمینگ با نمایشگرهای IPS، VA و Nano IPS.",
        "meta_title": "خرید مانیتور | مقایسه و راهنمای قیمت",
        "meta_description": "مقایسه و خرید انواع مانیتور ۲۴ تا ۳۲ اینچ برای برنامه‌نویسی، طراحی، اداری و گیمینگ با قیمت لحظه‌ای تومان و مشخصات کامل.",
    },
    {
        "slug": "storage",
        "name": "هارد و SSD",
        "icon_name": "hard-drive",
        "display_order": 2,
        "description": "حافظه‌های SSD داخلی NVMe و SATA با ظرفیت‌ها و سرعت‌های مختلف برای ارتقای سیستم.",
        "meta_title": "خرید هارد و SSD | قیمت و مقایسه",
        "meta_description": "راهنمای خرید و مقایسه SSDهای NVMe و SATA از برندهای سامسونگ، وسترن دیجیتال و کینگستون با قیمت لحظه‌ای تومان.",
    },
    {
        "slug": "ram",
        "name": "رم",
        "icon_name": "memory",
        "display_order": 3,
        "description": "ماژول‌های حافظه DDR4 و DDR5 برای سیستم‌های اداری، گیمینگ و رندرینگ.",
        "meta_title": "خرید رم کامپیوتر | DDR4 و DDR5",
        "meta_description": "مقایسه و خرید انواع رم DDR4 و DDR5 از کورسیر و کینگستون با ظرفیت، فرکانس و تاخیر مناسب برای گیمینگ و برنامه‌نویسی.",
    },
    {
        "slug": "printers",
        "name": "پرینتر",
        "icon_name": "printer",
        "display_order": 4,
        "description": "پرینترهای لیزری و جوهرافشان اداری، خانگی و چندکاره از برندهای HP و کانن.",
        "meta_title": "خرید پرینتر لیزری و جوهرافشان",
        "meta_description": "مقایسه و خرید انواع پرینتر لیزری، جوهرافشان و چندکاره از HP و کانن برای دفتر کار و منزل با قیمت لحظه‌ای تومان.",
    },
]

BRANDS = [
    {
        "slug": "asus",
        "name": "ASUS",
        "description": "برند تایوانی تولیدکننده مادربرد، لپ‌تاپ و نمایشگرهای حرفه‌ای و گیمینگ.",
    },
    {
        "slug": "lg",
        "name": "LG",
        "description": "برند کره‌ای پیشرو در نمایشگرهای Nano IPS و اولد.",
    },
    {
        "slug": "samsung",
        "name": "Samsung",
        "description": "برند کره‌ای فعال در حوزه نمایشگر، حافظه‌های NAND و SSD.",
    },
    {
        "slug": "western-digital",
        "name": "Western Digital",
        "description": "برند آمریکایی متخصص در هارد دیسک و حافظه‌های فلش.",
    },
    {
        "slug": "kingston",
        "name": "Kingston",
        "description": "برند آمریکایی شناخته‌شده در تولید رم و SSD.",
    },
    {
        "slug": "corsair",
        "name": "Corsair",
        "description": "برند آمریکایی متخصص در رم‌های گیمینگ، پاور و قطعات رایانه.",
    },
    {
        "slug": "hp",
        "name": "HP",
        "description": "برند آمریکایی پیشرو در پرینترهای لیزری و تجهیزات اداری.",
    },
    {
        "slug": "canon",
        "name": "Canon",
        "description": "برند ژاپنی تولیدکننده پرینترهای لیزری و جوهرافشان.",
    },
]

SPEC_GROUPS = [
    {
        "category": "monitors",
        "name": "مشخصات نمایشگر",
        "display_order": 1,
        "attributes": [
            {"slug": "screen-size", "name": "سایز صفحه", "unit": "اینچ", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 1},
            {"slug": "refresh-rate", "name": "نرخ نوسازی", "unit": "هرتز", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 2},
            {"slug": "panel-type", "name": "نوع پنل", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 3},
            {"slug": "resolution", "name": "رزولوشن", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 4},
            {"slug": "response-time", "name": "زمان پاسخ‌دهی", "unit": "میلی‌ثانیه", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 5},
            {"slug": "aspect-ratio", "name": "نسبت تصویر", "unit": "", "data_type": "text", "is_filterable": False, "is_comparable": True, "is_key_spec": False, "display_order": 6},
            {"slug": "color-gamut", "name": "پوشش رنگ", "unit": "", "data_type": "text", "is_filterable": False, "is_comparable": True, "is_key_spec": False, "display_order": 7},
        ],
    },
    {
        "category": "storage",
        "name": "مشخصات حافظه",
        "display_order": 1,
        "attributes": [
            {"slug": "capacity", "name": "ظرفیت", "unit": "گیگابایت", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 1},
            {"slug": "interface", "name": "رابط", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 2},
            {"slug": "read-speed", "name": "سرعت خواندن", "unit": "مگابایت بر ثانیه", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 3},
            {"slug": "write-speed", "name": "سرعت نوشتن", "unit": "مگابایت بر ثانیه", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": False, "display_order": 4},
            {"slug": "form-factor", "name": "فرم‌فکتور", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 5},
            {"slug": "memory-type", "name": "نوع حافظه", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": False, "display_order": 6},
        ],
    },
    {
        "category": "ram",
        "name": "مشخصات رم",
        "display_order": 1,
        "attributes": [
            {"slug": "memory-generation", "name": "نسل حافظه", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 1},
            {"slug": "frequency", "name": "فرکانس", "unit": "مگاهرتز", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 2},
            {"slug": "capacity", "name": "ظرفیت", "unit": "گیگابایت", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 3},
            {"slug": "cas-latency", "name": "تاخیر CL", "unit": "CL", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 4},
            {"slug": "profile", "name": "پروفایل", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": False, "display_order": 5},
            {"slug": "module-count", "name": "تعداد ماژول", "unit": "عدد", "data_type": "number", "is_filterable": False, "is_comparable": True, "is_key_spec": False, "display_order": 6},
        ],
    },
    {
        "category": "printers",
        "name": "مشخصات پرینتر",
        "display_order": 1,
        "attributes": [
            {"slug": "print-technology", "name": "نوع چاپ", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 1},
            {"slug": "print-speed", "name": "سرعت چاپ", "unit": "صفحه در دقیقه", "data_type": "number", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 2},
            {"slug": "duplex", "name": "چاپ دورو", "unit": "", "data_type": "boolean", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 3},
            {"slug": "wifi", "name": "اتصال وای‌فای", "unit": "", "data_type": "boolean", "is_filterable": True, "is_comparable": True, "is_key_spec": True, "display_order": 4},
            {"slug": "function-type", "name": "نوع عملکرد", "unit": "", "data_type": "text", "is_filterable": True, "is_comparable": True, "is_key_spec": False, "display_order": 5},
            {"slug": "paper-capacity", "name": "ظرفیت کاغذ", "unit": "برگ", "data_type": "number", "is_filterable": False, "is_comparable": True, "is_key_spec": False, "display_order": 6},
        ],
    },
]
