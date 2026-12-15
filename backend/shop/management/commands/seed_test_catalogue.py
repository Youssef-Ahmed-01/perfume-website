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
    ("Jackal Aqua", "unisex", "fresh", 850),
    ("Jackal Noir", "unisex", "woody_oud", 950),
    ("Jackal Verve", "unisex", "fresh", 900),
    ("Jackal Oud", "mens", "woody_oud", 1150),
    ("Jackal Cedar", "mens", "woody_oud", 950),
    ("Jackal Amber", "mens", "warm_sweet", 1050),
    ("Jackal Vetiver", "mens", "fresh", 900),
    ("Jackal Smoke", "mens", "night", 1100),
    ("Jackal Rose", "womens", "floral", 1050),
    ("Jackal Jasmine", "womens", "floral", 950),
    ("Jackal Vanilla", "womens", "warm_sweet", 1000),
    ("Jackal Peony", "womens", "floral", 900),
    ("Jackal Musk", "womens", "musk_clean", 850),
    ("Jackal Tobacco", "mens", "spice", 1100),
    ("Jackal Leather", "mens", "night", 1150),
    ("Jackal Poppy", "womens", "floral", 950),
    ("Jackal Magnolia", "womens", "floral", 1000),
    ("Jackal Fig", "unisex", "fresh", 900),
    ("Jackal Berry", "unisex", "warm_sweet", 950),
    ("Jackal Cardamom", "unisex", "spice", 1000),
]

# Test inspired-by names (Jo Malone, matched by family, as in prototype) + plain notes.
# TEST ONLY: replace with real inspired-by/notes before launch.
DETAILS = {
 "Jackal Aqua": ("Wood Sage & Sea Salt", "Fresh and salty, like sea air on skin.", "Sea salt, bergamot", "Sage", "Driftwood"),
 "Jackal Noir": ("Pomegranate Noir", "Dark, warm and a little mysterious.", "Pomegranate, raspberry", "Clove, pink pepper", "Patchouli, amber"),
 "Jackal Verve": ("Lime Basil & Mandarin", "Bright citrus with a green, herbal twist.", "Mandarin, lime", "Basil, thyme", "Vetiver"),
 "Jackal Oud": ("Oud & Bergamot", "Rich oud softened with bright bergamot.", "Bergamot", "Cedarwood", "Oud"),
 "Jackal Cedar": ("Cypress & Grapevine", "Dry woods, clean and confident.", "Cypress", "Grapevine", "Moss, amber"),
 "Jackal Amber": ("Myrrh & Tonka", "Warm resin and sweet tonka bean.", "Lavender", "Myrrh", "Tonka bean, almond"),
 "Jackal Vetiver": ("Vetiver & Golden Vanilla", "Earthy vetiver with a soft vanilla glow.", "Cardamom", "Vetiver", "Vanilla"),
 "Jackal Smoke": ("Incense & Cedrat", "Smoky incense for the night.", "Citron", "Incense", "Benzoin"),
 "Jackal Rose": ("Red Roses", "A fresh bouquet of roses, clean and romantic.", "Lemon, mint", "Red rose", "Honeycomb"),
 "Jackal Jasmine": ("Jasmine Sambac & Marigold", "Soft white flowers, warm and elegant.", "Marigold", "Jasmine sambac", "Benzoin resin"),
 "Jackal Vanilla": ("Vanilla & Anise", "Sweet vanilla with a gentle spice.", "Anise, bergamot", "Vanilla orchid", "Tonka bean"),
 "Jackal Peony": ("Peony & Blush Suede", "Soft peony petals with suede warmth.", "Red apple", "Peony, rose", "Suede"),
 "Jackal Musk": ("White Musk", "Clean skin scent, soft and quiet.", "Aldehydes", "White musk", "Amber"),
 "Jackal Tobacco": ("Tobacco & Mandarin", "Warm tobacco leaf with citrus lift.", "Mandarin", "Tobacco leaf", "Tonka bean"),
 "Jackal Leather": ("Leather & Artemisia", "Smooth leather, bold after dark.", "Artemisia", "Leather", "Cedarwood"),
 "Jackal Poppy": ("Poppy & Barley", "Bright poppy with soft, powdery warmth.", "Blackcurrant", "Poppy", "Barley, bran"),
 "Jackal Magnolia": ("Star Magnolia", "Delicate magnolia blossom, fresh and floral.", "Lemon, ginger", "Magnolia", "Sandalwood"),
 "Jackal Fig": ("Fig & Lotus Flower", "Green fig with a watery floral heart.", "Fig leaf", "Lotus flower", "Vetiver"),
 "Jackal Berry": ("Blackberry & Bay", "Juicy blackberry with green bay leaves.", "Blackberry", "Bay leaf", "Cedarwood"),
 "Jackal Cardamom": ("Mimosa & Cardamom", "Warm cardamom spice with soft mimosa.", "Cardamom", "Mimosa", "Tonka bean"),
}

BUNDLES = [
    ("Men's Discovery Bundle", 2500, ["Jackal Oud", "Jackal Cedar", "Jackal Amber"]),
    ("Women's Discovery Bundle", 2400, ["Jackal Rose", "Jackal Jasmine", "Jackal Vanilla"]),
    ("Jackal Discovery Bundle", 2200, ["Jackal Aqua", "Jackal Noir", "Jackal Verve"]),
]


class Command(BaseCommand):
    help = "Seed TEST catalogue (idempotent). Replace before launch."

    def handle(self, *args, **options):
        collections = {}
        for i, (name, slug) in enumerate([("Men's", "mens"), ("Women's", "womens"), ("Unisex", "unisex")]):
            collections[slug], _ = Collection.objects.update_or_create(
                slug=slug, defaults={"name": name, "sort_order": i, "active": True})

        variants = {}
        for idx, (name, gender, family, price) in enumerate(PERFUMES):
            product, _ = Product.objects.update_or_create(
                slug=slugify(name),
                defaults={
                    "name": name, "gender": gender, "scent_family": family,
                    "quote": QUOTES[idx % len(QUOTES)],
                    "description": DETAILS[name][1] + " (Test catalogue — replace before launch.)",
                    "inspired_by": DETAILS[name][0],
                    "notes_top": DETAILS[name][2], "notes_heart": DETAILS[name][3],
                    "notes_base": DETAILS[name][4],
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
                defaults={"name": name, "price": Decimal(price), "active": True, "is_test": True,
                          "description": "TEST bundle - replace before launch."})
            for component_name in components:
                BundleItem.objects.update_or_create(
                    bundle=bundle, variant=variants[component_name], defaults={"quantity": 1})

        StoreSettings.load()
        self.stdout.write(self.style.SUCCESS(
            f"Seeded TEST catalogue: {Product.objects.filter(is_test=True).count()} perfumes, "
            f"{Bundle.objects.filter(is_test=True).count()} bundles, no live offers."))
