"""Roles, Admin dashboard and QA-hardening tests (2026-12-15).

Covers: employee groups, API write permissions per role, review
tampering, wishlist duplicates, malformed carts, checkout validation,
order transitions (cancel/return restore stock once), Admin dashboard
visibility, and offer/settings validation.
"""
from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import TestCase
from rest_framework.test import APIClient

from . import services
from .admin import OfferForm
from .models import (Bundle, CustomerProfile, Offer, Order, Product,
                     ProductVariant, Review, StoreSettings, WishlistItem)
from .roles import sync_roles

User = get_user_model()
PASSWORD = "Test!Passw0rd99"


def make_staff(username, group_name=None, superuser=False):
    user = User.objects.create_user(
        username=username, email=f"{username}@example.com",
        password=PASSWORD, is_staff=True, is_superuser=superuser)
    if group_name:
        from django.contrib.auth.models import Group
        user.groups.add(Group.objects.get(name=group_name))
    CustomerProfile.objects.create(user=user, role="customer")
    return user


def make_product(name="Montu Aqua", price=850, stock=5):
    product = Product.objects.create(name=name, active=True, is_test=True)
    variant = ProductVariant.objects.create(
        product=product, sku=f"SKU-{product.slug}-50", size_ml=50,
        price=Decimal(price), stock=stock, active=True)
    return product, variant


def checkout(items, **overrides):
    data = {"items": items, "customer_name": "Test Customer",
            "phone": "01012345678", "email": "test@example.com",
            "governorate": "Alexandria", "city": "Smouha",
            "address_line": "1 Test Street", "payment_method": "cod"}
    data.update(overrides)
    return data


class RoleGroupTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        sync_roles()

    def test_sync_roles_idempotent_and_counts(self):
        result = sync_roles()
        self.assertEqual(set(result), {"مونتو Manager", "مونتو Order Staff",
                                       "مونتو Inventory Staff",
                                       "مونتو Content Staff"})
        self.assertTrue(all(count > 0 for count in result.values()))

    def test_role_permissions_least_privilege(self):
        manager = make_staff("mgr", "مونتو Manager")
        order_staff = make_staff("ord", "مونتو Order Staff")
        inventory = make_staff("inv", "مونتو Inventory Staff")
        content = make_staff("con", "مونتو Content Staff")

        self.assertTrue(manager.has_perm("shop.change_offer"))
        self.assertTrue(manager.has_perm("shop.view_auditlog"))
        self.assertFalse(manager.has_perm("auth.add_user"))  # owner adds people
        self.assertFalse(manager.has_perm("shop.delete_order"))

        self.assertTrue(order_staff.has_perm("shop.change_order"))
        self.assertFalse(order_staff.has_perm("shop.change_product"))
        self.assertFalse(order_staff.has_perm("shop.change_offer"))

        self.assertTrue(inventory.has_perm("shop.change_productvariant"))
        self.assertFalse(inventory.has_perm("shop.view_order"))  # no customer data
        self.assertFalse(inventory.has_perm("shop.change_offer"))

        self.assertTrue(content.has_perm("shop.add_product"))
        self.assertFalse(content.has_perm("shop.view_order"))
        self.assertFalse(content.has_perm("shop.add_offer"))  # money = manager

    def test_api_writes_enforce_roles(self):
        make_product()
        order_staff = make_staff("ord2", "مونتو Order Staff")
        content = make_staff("con2", "مونتو Content Staff")
        client = APIClient()

        client.force_authenticate(order_staff)
        denied = client.post("/api/products/", {"name": "Nope"}, format="json")
        self.assertEqual(denied.status_code, 403)

        client.force_authenticate(content)
        allowed = client.post("/api/products/", {"name": "Montu New"}, format="json")
        self.assertIn(allowed.status_code, (201, 400))  # not 403
        offer_denied = client.post(
            "/api/offers/", {"name": "X", "offer_type": "flat_percent",
                             "percent": "10"}, format="json")
        self.assertEqual(offer_denied.status_code, 403)


class HardeningTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        self.product, self.variant = make_product()

    def test_malformed_cart_is_400_not_500(self):
        client = APIClient()
        for items in ["x", [123], [{"type": "variant", "id": "x", "quantity": 1}],
                      [{"type": "variant", "id": self.variant.id, "quantity": "2"}],
                      [{"type": "variant", "id": self.variant.id, "quantity": True}]]:
            response = client.post("/api/cart/quote/", {"items": items},
                                   format="json")
            self.assertEqual(response.status_code, 400, items)

    def test_checkout_rejects_bad_email_and_governorate(self):
        client = APIClient()
        items = [{"type": "variant", "id": self.variant.id, "quantity": 1}]
        bad_email = client.post("/api/checkout/", checkout(items, email="nope"),
                                format="json")
        self.assertEqual(bad_email.status_code, 400)
        bad_gov = client.post("/api/checkout/",
                              checkout(items, governorate="Atlantis"),
                              format="json")
        self.assertEqual(bad_gov.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_idempotency_key_with_different_phone_reveals_nothing(self):
        items = [{"type": "variant", "id": self.variant.id, "quantity": 1}]
        services.create_order(checkout(items, idempotency_key="key-qa-1"))
        with self.assertRaises(services.ShopError):
            services.create_order(checkout(
                items, idempotency_key="key-qa-1", phone="01099999999"))

    def test_bundle_slug_collision_gets_suffix(self):
        first = Bundle.objects.create(name="Same Bundle", price=Decimal("100"))
        second = Bundle.objects.create(name="Same Bundle", price=Decimal("100"))
        self.assertNotEqual(first.slug, second.slug)

    def test_card_payment_cannot_be_switched_on_in_settings(self):
        settings_obj = StoreSettings.load()
        settings_obj.card_payment_enabled = True
        with self.assertRaises(ValidationError):
            settings_obj.full_clean()

    def test_offer_form_requires_products_for_selected_scope(self):
        form = OfferForm(data={
            "name": "X", "offer_type": "flat_percent", "percent": "10",
            "buy_quantity": 2, "get_quantity": 1, "scope": "only_selected",
            "priority": 100, "products": []})
        self.assertFalse(form.is_valid())
        self.assertIn("products", form.errors)


class OrderTransitionTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        self.product, self.variant = make_product(stock=5)
        self.order, _ = services.create_order(checkout(
            [{"type": "variant", "id": self.variant.id, "quantity": 2}]))

    def stock(self):
        self.variant.refresh_from_db()
        return self.variant.stock

    def test_happy_path_and_delivered_marks_cod_paid(self):
        self.assertEqual(self.stock(), 3)
        for status in ["confirmed", "processing", "shipped", "delivered"]:
            services.set_order_status(self.order, status)
        self.order.refresh_from_db()
        self.assertEqual(self.order.payment_status, "paid")
        self.assertEqual(self.stock(), 3)

    def test_invalid_jump_rejected(self):
        with self.assertRaises(services.ShopError):
            services.set_order_status(self.order, "delivered")  # pending -> delivered
        with self.assertRaises(services.ShopError):
            services.set_order_status(self.order, "shipped")

    def test_cancel_via_transition_restores_once(self):
        services.set_order_status(self.order, "cancelled")
        self.assertEqual(self.stock(), 5)
        with self.assertRaises(services.ShopError):
            services.set_order_status(self.order, "confirmed")

    def test_shipped_and_return_requested_cannot_cancel(self):
        for status in ["confirmed", "shipped"]:
            services.set_order_status(self.order, status)
        with self.assertRaises(services.ShopError):
            services.cancel_order(self.order)
        services.set_order_status(self.order, "return_requested")
        with self.assertRaises(services.ShopError):
            services.cancel_order(self.order)
        self.assertEqual(self.stock(), 3)  # not restored until goods return
        services.set_order_status(self.order, "returned")
        self.assertEqual(self.stock(), 5)


class ReviewAndWishlistTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        sync_roles()
        self.product, self.variant = make_product()
        self.owner = User.objects.create_user(
            username="buyer@example.com", email="buyer@example.com",
            password=PASSWORD)
        CustomerProfile.objects.create(user=self.owner)
        self.stranger = User.objects.create_user(
            username="other@example.com", email="other@example.com",
            password=PASSWORD)
        CustomerProfile.objects.create(user=self.stranger)
        order, _ = services.create_order(checkout(
            [{"type": "variant", "id": self.variant.id, "quantity": 1}]),
            customer=self.owner)
        order.status = Order.Status.DELIVERED
        order.save()
        self.review = Review.objects.create(
            customer=self.owner, product=self.product,
            order_item=order.items.first(), rating=5, body="Great",
            approved=True)

    def test_stranger_cannot_edit_or_delete_review(self):
        client = APIClient()
        client.force_authenticate(self.stranger)
        edited = client.patch(f"/api/reviews/{self.review.id}/",
                              {"body": "Hacked", "rating": 1}, format="json")
        self.assertEqual(edited.status_code, 404)
        deleted = client.delete(f"/api/reviews/{self.review.id}/")
        self.assertEqual(deleted.status_code, 404)
        self.review.refresh_from_db()
        self.assertEqual(self.review.body, "Great")

    def test_wishlist_duplicate_is_noop(self):
        client = APIClient()
        client.force_authenticate(self.owner)
        first = client.post("/api/wishlist/", {"product": self.product.id},
                            format="json")
        second = client.post("/api/wishlist/", {"product": self.product.id},
                             format="json")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(WishlistItem.objects.count(), 1)


class AdminDashboardTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        sync_roles()
        make_product()
        self.owner = make_staff("qaowner", superuser=True)
        self.order_staff = make_staff("qaorders", "مونتو Order Staff")
        self.inventory = make_staff("qainv", "مونتو Inventory Staff")

    def test_owner_dashboard_cards_and_advanced(self):
        self.client.force_login(self.owner)
        response = self.client.get("/admin/")
        self.assertEqual(response.status_code, 200)
        body = response.content.decode()
        for text in ["Orders", "Stock", "Perfumes", "Offers",
                     "Buy 2 Get 1 free", "Team", "Advanced",
                     "Test catalogue"]:
            self.assertIn(text, body)

    def test_order_staff_dashboard_hides_other_sections(self):
        self.client.force_login(self.order_staff)
        response = self.client.get("/admin/")
        body = response.content.decode()
        self.assertIn("Orders", body)
        self.assertNotIn("Add an employee", body)
        self.assertNotIn("Buy 2 Get 1 free", body)

    def test_inventory_staff_cannot_open_orders_admin(self):
        self.client.force_login(self.inventory)
        response = self.client.get("/admin/shop/order/")
        self.assertEqual(response.status_code, 403)

    def test_offer_preset_prefills_add_form_switched_off(self):
        self.client.force_login(self.owner)
        response = self.client.get(
            "/admin/shop/offer/add/?name=Buy+2+Get+1"
            "&offer_type=buy_x_get_y&buy_quantity=2&get_quantity=1&active=0")
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Buy 2 Get 1")

    def test_health_degraded_is_503(self):
        with mock.patch("core.views.connection") as conn:
            conn.cursor.side_effect = Exception("db down")
            response = APIClient().get("/api/health/")
        self.assertEqual(response.status_code, 503)


class AdminSimplicityTests(TestCase):
    """2026-12-16 Admin audit vs prototype: simple like the shop."""

    def setUp(self):
        StoreSettings.load()
        sync_roles()
        self.product, self.variant = make_product()
        self.owner = make_staff("simpleowner", superuser=True)
        self.inventory = make_staff("simpleinv", "مونتو Inventory Staff")

    def test_offer_preset_really_starts_switched_off(self):
        self.client.force_login(self.owner)
        for preset in (
                "name=Buy+2+Get+1&offer_type=buy_x_get_y"
                "&buy_quantity=2&get_quantity=1&scope=all&active=0",
                "name=40%25+sale&offer_type=flat_percent&percent=40"
                "&scope=all&active=0"):
            response = self.client.get(f"/admin/shop/offer/add/?{preset}")
            self.assertEqual(response.status_code, 200)
            body = response.content.decode()
            self.assertNotIn('id="id_active" checked', body)
            self.assertIn('id="id_active"', body)

    def test_dashboard_has_no_technical_sidebar_and_links_search_logs(self):
        self.client.force_login(self.owner)
        body = self.client.get("/admin/").content.decode()
        self.assertNotIn("Start typing to filter", body)
        self.assertNotIn("AUTHENTICATION AND AUTHORIZATION", body)
        self.assertIn("Searches with no results", body)
        self.assertIn("/admin/shop/searchlog/", body)

    def test_stock_list_price_and_stock_editable_inline(self):
        self.client.force_login(self.owner)
        body = self.client.get(
            "/admin/shop/productvariant/").content.decode()
        self.assertIn('name="form-0-price"', body)
        self.assertIn('name="form-0-stock"', body)
        self.assertIn("Stock &amp; prices", body)

    def test_inventory_staff_cannot_edit_price_in_stock_list(self):
        self.client.force_login(self.inventory)
        body = self.client.get(
            "/admin/shop/productvariant/").content.decode()
        self.assertIn('name="form-0-stock"', body)
        # price input is present but disabled for inventory staff
        price_input = body.split('name="form-0-price"', 1)[1][:200]
        self.assertIn("disabled", price_input)

    def test_customers_list_excludes_staff_and_owner(self):
        self.client.force_login(self.owner)
        body = self.client.get(
            "/admin/shop/customerprofile/").content.decode()
        self.assertIn("0 Customers", body)

    def test_order_page_hides_technical_fields(self):
        order, _ = services.create_order(checkout(
            [{"type": "variant", "id": self.variant.id, "quantity": 1}]))
        self.client.force_login(self.owner)
        body = self.client.get(
            f"/admin/shop/order/{order.id}/change/").content.decode()
        self.assertNotIn("Idempotency", body)
        self.assertNotIn("Offer snapshot", body)
        self.assertNotIn("Bundle contents snapshot", body)
        self.assertIn(order.code, body)

    def test_add_employee_page_is_plain(self):
        self.client.force_login(self.owner)
        response = self.client.get("/admin/auth/user/add/")
        self.assertEqual(response.status_code, 200)
        body = response.content.decode()
        self.assertNotIn("LDAP", body)
        self.assertNotIn("Password-based authentication", body)
