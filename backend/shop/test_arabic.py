"""Arabic bilingual (re-added 2026-12-16 at Youssef instruction):
Arabic product/bundle/offer/settings fields, Arabic search, snapshots."""
from decimal import Decimal

from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from . import services
from .models import Bundle, Offer, Product, StoreSettings
from .tests import checkout_data, make_product


class ArabicCatalogueTests(TestCase):
    def test_seed_fills_arabic_for_all_test_items(self):
        call_command("seed_test_catalogue")
        self.assertEqual(Product.objects.filter(is_test=True).count(), 20)
        self.assertEqual(Bundle.objects.filter(is_test=True).count(), 3)
        for p in Product.objects.filter(is_test=True):
            self.assertTrue(p.name_ar.startswith("مونتو "), p.name)
            self.assertTrue(p.description_ar, p.name)
            self.assertTrue(p.notes_top_ar and p.notes_heart_ar and p.notes_base_ar, p.name)
            self.assertTrue(p.quote_ar, p.name)
        for b in Bundle.objects.filter(is_test=True):
            self.assertTrue(b.name_ar.startswith("مونتو "), b.name)
            self.assertTrue(b.description_ar, b.name)
        settings_obj = StoreSettings.load()
        self.assertTrue(settings_obj.delivery_estimate_ar)
        # Delivery figures untouched by Arabic work.
        self.assertEqual(settings_obj.delivery_fee, Decimal("70"))
        self.assertEqual(settings_obj.free_delivery_threshold, Decimal("2000"))

    def test_product_api_exposes_arabic_fields(self):
        call_command("seed_test_catalogue")
        client = APIClient()
        data = client.get("/api/products/montu-oud/").json()
        self.assertEqual(data["name_ar"], "مونتو عود")
        self.assertTrue(data["description_ar"])
        self.assertTrue(data["notes_base_ar"])
        bundle = client.get("/api/bundles/montu-discovery-bundle/").json()
        self.assertEqual(bundle["name_ar"], "مونتو مجموعة الاكتشاف")
        self.assertTrue(all(i["product_name_ar"] for i in bundle["items"]))
        settings_data = client.get("/api/settings/").json()
        self.assertIn("announcement_ar", settings_data)
        self.assertIn("delivery_estimate_ar", settings_data)


class ArabicSearchTests(TestCase):
    def setUp(self):
        call_command("seed_test_catalogue")
        self.client = APIClient()

    def names(self, url):
        return [r["name"] for r in self.client.get(url).json()["results"]]

    def test_search_by_arabic_name(self):
        self.assertEqual(self.names("/api/products/?search=عود"), ["Montu Oud"])

    def test_search_by_english_and_inspired_by_still_works(self):
        self.assertIn("Montu Oud", self.names("/api/products/?search=Oud"))
        self.assertIn("Montu Aqua", self.names("/api/products/?search=Sea Salt"))

    def test_bundle_search_by_arabic_contents_and_name(self):
        self.assertIn("Men's Discovery Bundle",
                      self.names("/api/bundles/?search=عنبر"))
        self.assertIn("Montu Discovery Bundle",
                      self.names("/api/bundles/?search=مجموعة الاكتشاف"))


class ArabicOfferAndOrderTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        self.a, self.va = make_product("Montu Aqua", 850)
        self.a.name_ar = "مونتو أكوا"; self.a.save()
        self.b, self.vb = make_product("Montu Verve", 900)
        self.c, self.vc = make_product("Montu Noir", 950)

    def test_offer_arabic_name_in_quote_breakdown_and_hint(self):
        Offer.objects.create(
            name="Buy 2 Get 1", name_ar="اشترِ 2 واحصل على 1 مجانًا",
            offer_type="buy_x_get_y", buy_quantity=2, get_quantity=1, active=True)
        quote = services.quote_cart(
            [{"type": "variant", "id": v.id, "quantity": 1}
             for v in (self.va, self.vb, self.vc)])
        # 850+900+950, cheapest free, +70 delivery = 1920 (free delivery after offers).
        self.assertEqual(quote["total"], Decimal("1920.00"))
        self.assertEqual(quote["offer_breakdown"][0]["offer_ar"],
                         "اشترِ 2 واحصل على 1 مجانًا")
        hint_quote = services.quote_cart(
            [{"type": "variant", "id": self.va.id, "quantity": 1}])
        self.assertEqual(hint_quote["hints"][0]["offer_ar"],
                         "اشترِ 2 واحصل على 1 مجانًا")

    def test_tracking_item_carries_arabic_snapshot(self):
        order, _ = services.create_order(checkout_data(
            [{"type": "variant", "id": self.va.id, "quantity": 1}]))
        tracked = services.track_order(order.code, "01012345678")
        self.assertEqual(tracked["items"][0]["name"], "Montu Aqua")
        self.assertEqual(tracked["items"][0]["name_ar"], "مونتو أكوا")
        # Privacy unchanged: no address/phone/email in tracking payload.
        for key in ("address_line", "phone", "email", "customer_name"):
            self.assertNotIn(key, tracked)
