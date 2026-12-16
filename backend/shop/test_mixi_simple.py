"""MIXI-simple build (approved 2026-12-16): quick view and the scent
finder were removed from the shop (git-reversible); they never had API
endpoints and must not gain any. Card payment stays unconnected and is
never shown to shoppers as a choice. Featured = Admin sort order."""
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Product, StoreSettings


class RemovedFeatureTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_no_scent_finder_or_quick_view_endpoints(self):
        for url in ("/api/scent-finder/", "/api/quick-view/",
                    "/api/products/quick-view/"):
            self.assertEqual(self.client.get(url).status_code, 404, url)

    def test_card_payment_stays_off_and_unconnected(self):
        settings_obj = StoreSettings.load()
        self.assertFalse(settings_obj.card_payment_enabled)
        data = self.client.get("/api/settings/").json()
        self.assertFalse(data["card_payment_enabled"])

    def test_featured_order_is_admin_sort_order(self):
        call_command("seed_test_catalogue")
        first = Product.objects.order_by("sort_order", "name").first()
        results = self.client.get("/api/products/").json()["results"]
        self.assertEqual(results[0]["id"], first.id)
        self.assertEqual(len(results), 12)  # 12 per page, unchanged
