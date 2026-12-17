"""Seed the TEST catalogue (20 perfumes, 3 bundles). Idempotent.
Everything is marked is_test=True and must be replaced with real products,
prices and photos before launch. No contact details, no live offers,
no invented claims or photography."""
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.utils.text import slugify

from shop.models import Bundle, BundleItem, Collection, Product, ProductVariant, StoreSettings

QUOTES = [
    "Leave a lasting impression wherever you go.",
    "Awaken the senses within.",
    "Crafted for those who feel it fully.",
    "A scent as rich as the night.",
    "Let the essence settle in...",
]

# name, gender, scent_family, test price EGP (50ml)
PERFUMES = [
    ("Montu Aqua", "unisex", "fresh", 850),
    ("Montu Noir", "unisex", "woody_oud", 950),
    ("Montu Verve", "unisex", "fresh", 900),
    ("Montu Oud", "mens", "woody_oud", 1150),
    ("Montu Cedar", "mens", "woody_oud", 950),
    ("Montu Amber", "mens", "warm_sweet", 1050),
    ("Montu Vetiver", "mens", "fresh", 900),
    ("Montu Smoke", "mens", "night", 1100),
    ("Montu Rose", "womens", "floral", 1050),
    ("Montu Jasmine", "womens", "floral", 950),
    ("Montu Vanilla", "womens", "warm_sweet", 1000),
    ("Montu Peony", "womens", "floral", 900),
    ("Montu Musk", "womens", "musk_clean", 850),
    ("Montu Tobacco", "mens", "spice", 1100),
    ("Montu Leather", "mens", "night", 1150),
    ("Montu Poppy", "womens", "floral", 950),
    ("Montu Magnolia", "womens", "floral", 1000),
    ("Montu Fig", "unisex", "fresh", 900),
    ("Montu Berry", "unisex", "warm_sweet", 950),
    ("Montu Cardamom", "unisex", "spice", 1000),
]

# Test inspired-by names (Jo Malone, matched by family, as in prototype) + plain notes.
# TEST ONLY: replace with real inspired-by/notes before launch.
DETAILS = {
 "Montu Aqua": ("Wood Sage & Sea Salt", "Fresh and salty, like sea air on skin.", "Sea salt, bergamot", "Sage", "Driftwood"),
 "Montu Noir": ("Pomegranate Noir", "Dark, warm and a little mysterious.", "Pomegranate, raspberry", "Clove, pink pepper", "Patchouli, amber"),
 "Montu Verve": ("Lime Basil & Mandarin", "Bright citrus with a green, herbal twist.", "Mandarin, lime", "Basil, thyme", "Vetiver"),
 "Montu Oud": ("Oud & Bergamot", "Rich oud softened with bright bergamot.", "Bergamot", "Cedarwood", "Oud"),
 "Montu Cedar": ("Cypress & Grapevine", "Dry woods, clean and confident.", "Cypress", "Grapevine", "Moss, amber"),
 "Montu Amber": ("Myrrh & Tonka", "Warm resin and sweet tonka bean.", "Lavender", "Myrrh", "Tonka bean, almond"),
 "Montu Vetiver": ("Vetiver & Golden Vanilla", "Earthy vetiver with a soft vanilla glow.", "Cardamom", "Vetiver", "Vanilla"),
 "Montu Smoke": ("Incense & Cedrat", "Smoky incense for the night.", "Citron", "Incense", "Benzoin"),
 "Montu Rose": ("Red Roses", "A fresh bouquet of roses, clean and romantic.", "Lemon, mint", "Red rose", "Honeycomb"),
 "Montu Jasmine": ("Jasmine Sambac & Marigold", "Soft white flowers, warm and elegant.", "Marigold", "Jasmine sambac", "Benzoin resin"),
 "Montu Vanilla": ("Vanilla & Anise", "Sweet vanilla with a gentle spice.", "Anise, bergamot", "Vanilla orchid", "Tonka bean"),
 "Montu Peony": ("Peony & Blush Suede", "Soft peony petals with suede warmth.", "Red apple", "Peony, rose", "Suede"),
 "Montu Musk": ("White Musk", "Clean skin scent, soft and quiet.", "Aldehydes", "White musk", "Amber"),
 "Montu Tobacco": ("Tobacco & Mandarin", "Warm tobacco leaf with citrus lift.", "Mandarin", "Tobacco leaf", "Tonka bean"),
 "Montu Leather": ("Leather & Artemisia", "Smooth leather, bold after dark.", "Artemisia", "Leather", "Cedarwood"),
 "Montu Poppy": ("Poppy & Barley", "Bright poppy with soft, powdery warmth.", "Blackcurrant", "Poppy", "Barley, bran"),
 "Montu Magnolia": ("Star Magnolia", "Delicate magnolia blossom, fresh and floral.", "Lemon, ginger", "Magnolia", "Sandalwood"),
 "Montu Fig": ("Fig & Lotus Flower", "Green fig with a watery floral heart.", "Fig leaf", "Lotus flower", "Vetiver"),
 "Montu Berry": ("Blackberry & Bay", "Juicy blackberry with green bay leaves.", "Blackberry", "Bay leaf", "Cedarwood"),
 "Montu Cardamom": ("Mimosa & Cardamom", "Warm cardamom spice with soft mimosa.", "Cardamom", "Mimosa", "Tonka bean"),
}

QUOTES_AR = [
    "اترك انطباعًا يدوم أينما ذهبت.",
    "أيقظ الحواس في داخلك.",
    "صُنع لمن يشعر به بكلّيته.",
    "عطر غني كالليل.",
    "دع الجوهر يستقر فيك...",
]

# Arabic test catalogue: brand in Arabic (مونتو), descriptor in Arabic.
# name_ar, description_ar, notes_top_ar, notes_heart_ar, notes_base_ar
DETAILS_AR = {
 "Montu Aqua": ("مونتو أكوا", "منعش ومالح، كنسيم البحر على البشرة.", "ملح البحر، برغموت", "مريمية", "خشب منجرف"),
 "Montu Noir": ("مونتو نوار", "داكن ودافئ وفيه شيء من الغموض.", "رمان، توت العليق", "قرنفل، فلفل وردي", "باتشولي، عنبر"),
 "Montu Verve": ("مونتو حيوية", "حمضيات مشرقة بلمسة خضراء عشبية.", "يوسفي، ليمون أخضر", "ريحان، زعتر", "نجيل الهند"),
 "Montu Oud": ("مونتو عود", "عود غني يخففه برغموت مشرق.", "برغموت", "خشب الأرز", "عود"),
 "Montu Cedar": ("مونتو أرز", "أخشاب جافة، نظيفة وواثقة.", "سرو", "كرمة العنب", "طحلب، عنبر"),
 "Montu Amber": ("مونتو عنبر", "راتنج دافئ وحبوب تونكا حلوة.", "لافندر", "مرّ", "حبوب التونكا، لوز"),
 "Montu Vetiver": ("مونتو فيتيفر", "نجيل هند ترابي بتوهج فانيليا ناعم.", "هيل", "نجيل الهند", "فانيليا"),
 "Montu Smoke": ("مونتو دخان", "بخور دخاني لليل.", "أترج", "بخور", "جاوي"),
 "Montu Rose": ("مونتو ورد", "باقة ورد طازجة، نظيفة ورومانسية.", "ليمون، نعناع", "ورد أحمر", "قرص العسل"),
 "Montu Jasmine": ("مونتو ياسمين", "زهور بيضاء ناعمة، دافئة وأنيقة.", "مخملية", "ياسمين سامباك", "راتنج الجاوي"),
 "Montu Vanilla": ("مونتو فانيليا", "فانيليا حلوة بتوابل رقيقة.", "يانسون، برغموت", "أوركيد الفانيليا", "حبوب التونكا"),
 "Montu Peony": ("مونتو فاوانيا", "بتلات فاوانيا ناعمة بدفء الشمواه.", "تفاح أحمر", "فاوانيا، ورد", "شمواه"),
 "Montu Musk": ("مونتو مسك", "عطر بشرة نظيف، ناعم وهادئ.", "ألدهيدات", "مسك أبيض", "عنبر"),
 "Montu Tobacco": ("مونتو تبغ", "ورق تبغ دافئ بلمسة حمضيات.", "يوسفي", "ورق التبغ", "حبوب التونكا"),
 "Montu Leather": ("مونتو جلد", "جلد ناعم، جريء بعد حلول الظلام.", "شيح", "جلد", "خشب الأرز"),
 "Montu Poppy": ("مونتو خشخاش", "خشخاش مشرق بدفء بودري ناعم.", "كشمش أسود", "خشخاش", "شعير، نخالة"),
 "Montu Magnolia": ("مونتو ماغنوليا", "زهر ماغنوليا رقيق، منعش وزهري.", "ليمون، زنجبيل", "ماغنوليا", "خشب الصندل"),
 "Montu Fig": ("مونتو تين", "تين أخضر بقلب زهري مائي.", "ورق التين", "زهرة اللوتس", "نجيل الهند"),
 "Montu Berry": ("مونتو توت", "توت أسود عصيري بأوراق غار خضراء.", "توت أسود", "ورق الغار", "خشب الأرز"),
 "Montu Cardamom": ("مونتو هيل", "هيل دافئ مع ميموزا ناعمة.", "هيل", "ميموزا", "حبوب التونكا"),
}

BUNDLES_AR = {
    "Men's Discovery Bundle": ("مونتو مجموعة اكتشاف رجالية", "مجموعة تجريبية — تُستبدل قبل الإطلاق."),
    "Women's Discovery Bundle": ("مونتو مجموعة اكتشاف نسائية", "مجموعة تجريبية — تُستبدل قبل الإطلاق."),
    "Montu Discovery Bundle": ("مونتو مجموعة الاكتشاف", "مجموعة تجريبية — تُستبدل قبل الإطلاق."),
}

BUNDLES = [
    ("Men's Discovery Bundle", 2500, ["Montu Oud", "Montu Cedar", "Montu Amber"]),
    ("Women's Discovery Bundle", 2400, ["Montu Rose", "Montu Jasmine", "Montu Vanilla"]),
    ("Montu Discovery Bundle", 2200, ["Montu Aqua", "Montu Noir", "Montu Verve"]),
]


class Command(BaseCommand):
    help = "Seed TEST catalogue (idempotent). Replace before launch."

    def handle(self, *args, **options):
        collections = {}
        for i, (name, slug, name_ar) in enumerate([
                ("Men's", "mens", "رجالية"), ("Women's", "womens", "نسائية"),
                ("Unisex", "unisex", "للجنسين")]):
            collections[slug], _ = Collection.objects.update_or_create(
                slug=slug, defaults={"name": name, "name_ar": name_ar,
                                     "sort_order": i, "active": True})

        variants = {}
        for idx, (name, gender, family, price) in enumerate(PERFUMES):
            product, _ = Product.objects.update_or_create(
                slug=slugify(name),
                defaults={
                    "name": name, "name_ar": DETAILS_AR[name][0],
                    "gender": gender, "scent_family": family,
                    "quote": QUOTES[idx % len(QUOTES)],
                    "quote_ar": QUOTES_AR[idx % len(QUOTES_AR)],
                    "description": DETAILS[name][1] + " (Test catalogue — replace before launch.)",
                    "description_ar": DETAILS_AR[name][1] + " (كتالوج تجريبي — يُستبدل قبل الإطلاق.)",
                    "inspired_by": DETAILS[name][0],
                    "notes_top": DETAILS[name][2], "notes_heart": DETAILS[name][3],
                    "notes_base": DETAILS[name][4],
                    "notes_top_ar": DETAILS_AR[name][2],
                    "notes_heart_ar": DETAILS_AR[name][3],
                    "notes_base_ar": DETAILS_AR[name][4],
                    "sort_order": idx, "active": True, "is_test": True,
                })
            product.collections.set([collections[s] for s in product.effective_collection_slugs])
            variant, _ = ProductVariant.objects.update_or_create(
                sku=f"TEST-{slugify(name).upper()}-50",
                defaults={"product": product, "size_ml": 50, "price": Decimal(price),
                          "stock": 10, "active": True})
            variants[name] = variant

        for name, price, components in BUNDLES:
            bundle, _ = Bundle.objects.update_or_create(
                slug=slugify(name),
                defaults={"name": name, "name_ar": BUNDLES_AR[name][0],
                          "price": Decimal(price), "active": True, "is_test": True,
                          "description": "TEST bundle - replace before launch.",
                          "description_ar": BUNDLES_AR[name][1]})
            for component_name in components:
                BundleItem.objects.update_or_create(
                    bundle=bundle, variant=variants[component_name], defaults={"quantity": 1})

        settings_obj = StoreSettings.load()
        if not settings_obj.delivery_estimate_ar:
            settings_obj.delivery_estimate_ar = "2–5 أيام عمل"
            settings_obj.save(update_fields=["delivery_estimate_ar", "updated_at"])
        self.stdout.write(self.style.SUCCESS(
            f"Seeded TEST catalogue: {Product.objects.filter(is_test=True).count()} perfumes, "
            f"{Bundle.objects.filter(is_test=True).count()} bundles, no live offers."))
