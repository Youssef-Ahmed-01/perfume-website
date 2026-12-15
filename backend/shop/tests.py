from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import TestCase
from rest_framework.test import APIClient

from . import services
from .models import (Bundle, BundleItem, Collection, CustomerProfile, Offer,
                     Order, Product, ProductVariant, SearchLog, StoreSettings)

User = get_user_model()


def make_product(name, price, stock=10, gender="unisex", family="fresh", inspired_by=""):
    product = Product.objects.create(name=name, gender=gender, scent_family=family,
                                     inspired_by=inspired_by, active=True, is_test=True)
    variant = ProductVariant.objects.create(
        product=product, sku=f"SKU-{product.slug}-50", size_ml=50,
        price=Decimal(price), stock=stock, active=True)
    return product, variant


def checkout_data(items, **overrides):
    data = {
        "items": items, "customer_name": "Test Customer", "phone": "+20 101 234 5678",
        "email": "test@example.com", "governorate": "Alexandria", "city": "Smouha",
        "address_line": "1 Test Street", "payment_method": "cod",
    }
    data.update(overrides)
    return data


class PhoneTests(TestCase):
    def test_normalises_formats(self):
        for raw in ["01012345678", "+201012345678", "00201012345678", "+20 101 234 5678"]:
            self.assertEqual(services.normalize_egyptian_phone(raw), "01012345678")

    def test_rejects_invalid(self):
        for raw in ["1012345678", "01312345678", "123", "", None]:
            self.assertIsNone(services.normalize_egyptian_phone(raw))


class OfferEngineTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        self.a, self.va = make_product("Jackal Aqua", 850)
        self.b, self.vb = make_product("Jackal Verve", 900)
        self.c, self.vc = make_product("Jackal Noir", 950)

    def quote(self, items):
        return services.quote_cart(items)

    def items(self, *variants):
        return [{"type": "variant", "id": v.id, "quantity": 1} for v in variants]

    def test_buy_2_get_1_cheapest_free(self):
        Offer.objects.create(name="Buy 2 Get 1", offer_type="buy_x_get_y",
                             buy_quantity=2, get_quantity=1, active=True)
        q = self.quote(self.items(self.va, self.vb, self.vc))
        self.assertEqual(q["offer_discount"], Decimal("850.00"))
        self.assertEqual(q["subtotal_after_offers"], Decimal("1850.00"))
        # Free delivery is after offers: 1850 < 2000, so delivery applies.
        self.assertEqual(q["delivery_fee"], Decimal("70.00"))
        self.assertEqual(q["total"], Decimal("1920.00"))

    def test_buy_2_get_1_hint_and_six_units(self):
        Offer.objects.create(name="Buy 2 Get 1", offer_type="buy_x_get_y",
                             buy_quantity=2, get_quantity=1, active=True)
        q = self.quote([{"type": "variant", "id": self.va.id, "quantity": 2}])
        self.assertEqual(q["offer_discount"], Decimal("0.00"))
        self.assertEqual(q["hints"][0]["add_more"], 1)
        q6 = self.quote([{"type": "variant", "id": self.va.id, "quantity": 6}])
        self.assertEqual(q6["offer_discount"], Decimal("1700.00"))  # 2 free

    def test_buy_2_get_2(self):
        Offer.objects.create(name="Buy 2 Get 2", offer_type="buy_x_get_y",
                             buy_quantity=2, get_quantity=2, active=True)
        q = self.quote([{"type": "variant", "id": self.va.id, "quantity": 4}])
        self.assertEqual(q["offer_discount"], Decimal("1700.00"))

    def test_percent_at_qty_30_at_2(self):
        Offer.objects.create(name="30% at 2", offer_type="percent_at_qty",
                             buy_quantity=2, percent=30, active=True)
        q = self.quote(self.items(self.va, self.vb))
        self.assertEqual(q["offer_discount"], Decimal("525.00"))  # 30% of 1750

    def test_flat_40_sale(self):
        Offer.objects.create(name="40% sale", offer_type="flat_percent",
                             percent=40, active=True)
        q = self.quote(self.items(self.va))
        self.assertEqual(q["offer_discount"], Decimal("340.00"))

    def test_scope_only_selected_and_except_selected(self):
        offer = Offer.objects.create(name="Only Aqua", offer_type="flat_percent", percent=50,
                                     scope="only_selected", active=True)
        offer.products.set([self.a])
        q = self.quote(self.items(self.va, self.vb))
        self.assertEqual(q["offer_discount"], Decimal("425.00"))

        offer.scope = "all_except_selected"
        offer.save()
        q = self.quote(self.items(self.va, self.vb))
        self.assertEqual(q["offer_discount"], Decimal("450.00"))  # only Verve discounted

    def test_no_double_discount_priority(self):
        Offer.objects.create(name="Flat 40", offer_type="flat_percent", percent=40,
                             active=True, priority=1)
        Offer.objects.create(name="Buy 2 Get 1", offer_type="buy_x_get_y",
                             buy_quantity=2, get_quantity=1, active=True, priority=2)
        q = self.quote(self.items(self.va, self.vb, self.vc))
        # First offer consumes all units; second adds nothing.
        self.assertEqual(q["offer_discount"], Decimal("1080.00"))  # 40% of 2700
        self.assertEqual(len(q["offer_breakdown"]), 1)

    def test_bundles_excluded_from_offers(self):
        bundle = Bundle.objects.create(name="Test Bundle", price=Decimal("2000"), active=True)
        BundleItem.objects.create(bundle=bundle, variant=self.va, quantity=1)
        BundleItem.objects.create(bundle=bundle, variant=self.vb, quantity=1)
        BundleItem.objects.create(bundle=bundle, variant=self.vc, quantity=1)
        Offer.objects.create(name="Flat 40", offer_type="flat_percent", percent=40, active=True)
        q = self.quote([{"type": "bundle", "id": bundle.id, "quantity": 1}])
        self.assertEqual(q["offer_discount"], Decimal("0.00"))
        self.assertEqual(q["delivery_fee"], Decimal("0.00"))  # 2000 reaches free threshold

    def test_inactive_offer_does_not_apply(self):
        Offer.objects.create(name="Off", offer_type="flat_percent", percent=40, active=False)
        q = self.quote(self.items(self.va))
        self.assertEqual(q["offer_discount"], Decimal("0.00"))


class OrderFlowTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        self.a, self.va = make_product("Jackal Aqua", 850, stock=5)
        self.b, self.vb = make_product("Jackal Noir", 950, stock=5)
        self.bundle = Bundle.objects.create(name="Duo Bundle", price=Decimal("1600"), active=True)
        BundleItem.objects.create(bundle=self.bundle, variant=self.va, quantity=1)
        BundleItem.objects.create(bundle=self.bundle, variant=self.vb, quantity=1)

    def test_guest_cod_order_deducts_stock_and_snapshots(self):
        order, created = services.create_order(checkout_data(
            [{"type": "variant", "id": self.va.id, "quantity": 2}]))
        self.assertTrue(created)
        self.va.refresh_from_db()
        self.assertEqual(self.va.stock, 3)
        self.assertEqual(order.phone, "01012345678")
        self.assertEqual(order.payment_status, "pending_collection")
        self.assertEqual(order.items.first().product_name, "Jackal Aqua")
        self.assertTrue(order.code.startswith("JACKAL-"))

    def test_bundle_order_deducts_components(self):
        services.create_order(checkout_data([{"type": "bundle", "id": self.bundle.id, "quantity": 2}]))
        self.va.refresh_from_db(); self.vb.refresh_from_db()
        self.assertEqual((self.va.stock, self.vb.stock), (3, 3))

    def test_aggregate_oversell_bundle_plus_component_rejected(self):
        # 4 bundles need 4 Aqua + 2 single Aqua = 6 > stock 5.
        with self.assertRaises(services.ShopError):
            services.create_order(checkout_data([
                {"type": "bundle", "id": self.bundle.id, "quantity": 4},
                {"type": "variant", "id": self.va.id, "quantity": 2},
            ]))
        self.va.refresh_from_db()
        self.assertEqual(self.va.stock, 5)  # nothing deducted

    def test_idempotency_no_duplicate_order(self):
        data = checkout_data([{"type": "variant", "id": self.va.id, "quantity": 1}],
                             idempotency_key="test-key-1")
        first, created1 = services.create_order(data)
        second, created2 = services.create_order(data)
        self.assertTrue(created1); self.assertFalse(created2)
        self.assertEqual(first.pk, second.pk)
        self.va.refresh_from_db()
        self.assertEqual(self.va.stock, 4)  # deducted once

    def test_card_payment_rejected_not_faked(self):
        with self.assertRaises(services.ShopError):
            services.create_order(checkout_data(
                [{"type": "variant", "id": self.va.id, "quantity": 1}], payment_method="card"))
        self.assertEqual(Order.objects.count(), 0)

    def test_invalid_phone_rejected(self):
        with self.assertRaises(services.ShopError):
            services.create_order(checkout_data(
                [{"type": "variant", "id": self.va.id, "quantity": 1}], phone="12345"))

    def test_cancel_restores_stock_once(self):
        order, _ = services.create_order(checkout_data(
            [{"type": "bundle", "id": self.bundle.id, "quantity": 1}]))
        services.cancel_order(order)
        self.va.refresh_from_db(); self.vb.refresh_from_db()
        self.assertEqual((self.va.stock, self.vb.stock), (5, 5))
        with self.assertRaises(services.ShopError):
            services.cancel_order(order)
        self.va.refresh_from_db()
        self.assertEqual(self.va.stock, 5)

    def test_delivered_cannot_cancel(self):
        order, _ = services.create_order(checkout_data(
            [{"type": "variant", "id": self.va.id, "quantity": 1}]))
        order.status = Order.Status.DELIVERED
        order.save()
        with self.assertRaises(services.ShopError):
            services.cancel_order(order)


class TrackingPrivacyTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        _, self.va = make_product("Jackal Aqua", 850, stock=5)
        self.order, _ = services.create_order(checkout_data(
            [{"type": "variant", "id": self.va.id, "quantity": 1}]))

    def test_tracking_requires_code_and_phone(self):
        result = services.track_order(self.order.code, "00201012345678")
        self.assertEqual(result["code"], self.order.code)
        for leaked in ["address_line", "phone", "email", "customer_name", "delivery_instructions"]:
            self.assertNotIn(leaked, result)
        with self.assertRaises(services.ShopError):
            services.track_order(self.order.code, "01099999999")  # wrong phone
        with self.assertRaises(services.ShopError):
            services.track_order("", "01012345678")  # phone alone never works

    def test_lost_code_recovery_minimal(self):
        result = services.recover_order_code("test customer", "TEST@example.com", "+201012345678")
        self.assertEqual(result[0]["code"], self.order.code)
        self.assertEqual(set(result[0].keys()), {"code", "status", "city", "governorate"})
        with self.assertRaises(services.ShopError):
            services.recover_order_code("Test Customer", "wrong@example.com", "01012345678")


class ApiTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        self.client = APIClient()
        for slug, name in [("mens", "Men's"), ("womens", "Women's"), ("unisex", "Unisex")]:
            Collection.objects.create(name=name, slug=slug)
        self.uni, self.vuni = make_product("Jackal Aqua", 850, gender="unisex",
                                           inspired_by="Wood Sage Test")
        self.mens, self.vmens = make_product("Jackal Oud", 1150, gender="mens", family="woody_oud")

    def test_products_search_by_inspired_by(self):
        response = self.client.get("/api/products/?search=Wood Sage")
        self.assertEqual(response.status_code, 200)
        names = [p["name"] for p in response.data["results"]] if "results" in response.data else \
            [p["name"] for p in response.data]
        self.assertIn("Jackal Aqua", names)

    def test_unisex_in_mens_and_womens_collections(self):
        for collection in ["mens", "womens", "unisex"]:
            response = self.client.get(f"/api/products/?collection={collection}")
            data = response.data["results"] if "results" in response.data else response.data
            self.assertIn("Jackal Aqua", [p["name"] for p in data], collection)
        response = self.client.get("/api/products/?collection=womens")
        data = response.data["results"] if "results" in response.data else response.data
        self.assertNotIn("Jackal Oud", [p["name"] for p in data])

    def test_guest_checkout_and_tracking_api(self):
        response = self.client.post("/api/checkout/", checkout_data(
            [{"type": "variant", "id": self.vuni.id, "quantity": 1}]), format="json")
        self.assertEqual(response.status_code, 201)
        code = response.data["code"]
        tracked = self.client.post("/api/orders/track/",
                                   {"code": code, "phone": "01012345678"}, format="json")
        self.assertEqual(tracked.status_code, 200)
        self.assertNotIn("address_line", tracked.data)
        phone_only = self.client.post("/api/orders/track/",
                                      {"phone": "01012345678"}, format="json")
        self.assertEqual(phone_only.status_code, 404)

    def test_public_cannot_write_products(self):
        response = self.client.post("/api/products/", {"name": "Hacked"}, format="json")
        self.assertIn(response.status_code, (401, 403))

    def test_settings_api_no_invented_contacts(self):
        response = self.client.get("/api/settings/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["whatsapp"], "")
        self.assertFalse(response.data["card_payment_enabled"])


class OwnerLockoutTests(TestCase):
    def test_last_owner_cannot_be_demoted(self):
        user = User.objects.create_user(username="owner1")
        profile = CustomerProfile.objects.create(user=user, role="owner")
        profile.role = "manager"
        with self.assertRaises(ValidationError):
            profile.save()


class SearchTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        make_product("Jackal Aqua", 850, inspired_by="Sauvage")

    def test_typo_search_finds_inspired_by(self):
        r = self.client.get("/api/products/?search=sauvge")
        self.assertEqual(r.data["count"], 1)

    def test_zero_result_search_is_logged_for_admin(self):
        r = self.client.get("/api/products/?search=zzzzqq&log=1")
        self.assertEqual(r.data["count"], 0)
        self.assertTrue(SearchLog.objects.filter(term="zzzzqq").exists())

    def test_predictive_search_does_not_log(self):
        self.client.get("/api/products/?search=zzzzqq")
        self.assertFalse(SearchLog.objects.exists())
