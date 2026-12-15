"""Customer auth + order email tests. Run: python manage.py test shop.test_auth
(Django's test runner swaps EMAIL_BACKEND to locmem, so mail.outbox works.)"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase
from rest_framework.test import APIClient

from . import services
from .models import CustomerProfile, Order, Product, ProductVariant, StoreSettings

User = get_user_model()
PASSWORD = "Str0ng!Passw0rd"


def register_payload(**overrides):
    data = {"name": "Test Customer", "email": "Customer@Example.com",
            "password": PASSWORD, "phone": "+20 101 234 5678"}
    data.update(overrides)
    return data


class AuthApiTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        self.client = APIClient()

    def register(self, **overrides):
        return self.client.post("/api/auth/register/", register_payload(**overrides),
                                format="json")

    def auth_client(self, token):
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        return client

    def test_register_creates_customer_profile_and_token(self):
        response = self.register()
        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(response.data["token"])
        user = response.data["user"]
        self.assertEqual(user["email"], "customer@example.com")  # lower-cased
        self.assertEqual(user["name"], "Test Customer")
        self.assertEqual(user["phone"], "01012345678")  # normalised
        self.assertEqual(user["role"], "customer")
        profile = CustomerProfile.objects.get(user__email="customer@example.com")
        self.assertEqual(profile.role, "customer")
        self.assertFalse(profile.user.is_staff)  # never staff via register

    def test_register_phone_optional(self):
        response = self.register(email="nophone@example.com", phone="")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["user"]["phone"], "")

    def test_register_duplicate_email_rejected(self):
        self.assertEqual(self.register().status_code, 201)
        response = self.register(email="CUSTOMER@example.com")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(User.objects.filter(email="customer@example.com").count(), 1)

    def test_register_weak_password_and_bad_phone_rejected(self):
        weak = self.register(email="weak@example.com", password="12345678")
        self.assertEqual(weak.status_code, 400)
        bad_phone = self.register(email="phone@example.com", phone="12345")
        self.assertEqual(bad_phone.status_code, 400)
        self.assertFalse(User.objects.filter(email="weak@example.com").exists())

    def test_login_wrong_password_and_unknown_email_same_error(self):
        self.register()
        wrong = self.client.post("/api/auth/login/", {
            "email": "customer@example.com", "password": "Wrong!Passw0rd"}, format="json")
        unknown = self.client.post("/api/auth/login/", {
            "email": "nobody@example.com", "password": PASSWORD}, format="json")
        self.assertEqual(wrong.status_code, 401)
        self.assertEqual(unknown.status_code, 401)
        self.assertEqual(wrong.data["detail"], unknown.data["detail"])

    def test_login_me_and_logout_revokes_token(self):
        token = self.register().data["token"]
        login = self.client.post("/api/auth/login/", {
            "email": "Customer@Example.com", "password": PASSWORD}, format="json")
        self.assertEqual(login.status_code, 200, login.data)
        self.assertEqual(login.data["token"], token)  # one token per user

        client = self.auth_client(token)
        me = client.get("/api/auth/me/")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.data["email"], "customer@example.com")

        self.assertEqual(client.post("/api/auth/logout/").status_code, 200)
        self.assertEqual(client.get("/api/auth/me/").status_code, 401)

    def test_me_staff_flags_customer_false_staff_true(self):
        self.register()
        login = self.client.post("/api/auth/login/", {
            "email": "customer@example.com", "password": PASSWORD}, format="json")
        self.assertFalse(login.data["user"]["is_staff"])
        self.assertFalse(login.data["user"]["is_superuser"])
        me = self.auth_client(login.data["token"]).get("/api/auth/me/")
        self.assertFalse(me.data["is_staff"])
        self.assertFalse(me.data["is_superuser"])

        staff = User.objects.create_user(
            username="owner-name", email="owner@example.com",
            password=PASSWORD, is_staff=True, is_superuser=True)
        # Sign in by email even though username is not the email.
        staff_login = self.client.post("/api/auth/login/", {
            "email": "Owner@Example.com", "password": PASSWORD}, format="json")
        self.assertEqual(staff_login.status_code, 200, staff_login.data)
        self.assertTrue(staff_login.data["user"]["is_staff"])
        self.assertTrue(staff_login.data["user"]["is_superuser"])
        staff_me = self.auth_client(staff_login.data["token"]).get("/api/auth/me/")
        self.assertTrue(staff_me.data["is_staff"])
        self.assertTrue(staff_me.data["is_superuser"])
        # Flags describe only the caller; no other users are listed.
        self.assertNotIn("users", staff_me.data)

    def test_me_requires_auth(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
        bad = self.auth_client("not-a-real-token")
        self.assertEqual(bad.get("/api/auth/me/").status_code, 401)

    def test_forgot_password_generic_and_emails_only_real_account(self):
        self.register()
        mail.outbox.clear()
        real = self.client.post("/api/auth/forgot-password/",
                                {"email": "customer@example.com"}, format="json")
        self.assertEqual(real.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("reset_uid=", mail.outbox[0].body)
        self.assertIn("reset_token=", mail.outbox[0].body)

        fake = self.client.post("/api/auth/forgot-password/",
                                {"email": "nobody@example.com"}, format="json")
        self.assertEqual(fake.status_code, 200)
        self.assertEqual(fake.data, real.data)  # identical, no enumeration
        self.assertEqual(len(mail.outbox), 1)  # nothing sent for unknown email

    def test_reset_password_flow_revokes_old_token(self):
        old_token = self.register().data["token"]
        self.client.post("/api/auth/forgot-password/",
                         {"email": "customer@example.com"}, format="json")
        body = mail.outbox[-1].body
        uid = body.split("reset_uid=")[1].split("&")[0].strip()
        token = body.split("reset_token=")[1].split()[0].strip()

        bad = self.client.post("/api/auth/reset-password/", {
            "uid": uid, "token": "bogus", "password": "New!Passw0rd99"}, format="json")
        self.assertEqual(bad.status_code, 400)

        done = self.client.post("/api/auth/reset-password/", {
            "uid": uid, "token": token, "password": "New!Passw0rd99"}, format="json")
        self.assertEqual(done.status_code, 200, done.data)

        # Old token revoked, old password dead, new password works.
        self.assertEqual(self.auth_client(old_token).get("/api/auth/me/").status_code, 401)
        old_login = self.client.post("/api/auth/login/", {
            "email": "customer@example.com", "password": PASSWORD}, format="json")
        self.assertEqual(old_login.status_code, 401)
        new_login = self.client.post("/api/auth/login/", {
            "email": "customer@example.com", "password": "New!Passw0rd99"}, format="json")
        self.assertEqual(new_login.status_code, 200)

    def test_my_orders_and_wishlist_work_with_token(self):
        token = self.register().data["token"]
        user = User.objects.get(email="customer@example.com")
        product = Product.objects.create(name="Jackal Aqua", active=True, is_test=True)
        variant = ProductVariant.objects.create(
            product=product, sku="SKU-AUTH-50", size_ml=50,
            price=Decimal("850"), stock=5, active=True)
        order, _ = services.create_order({
            "items": [{"type": "variant", "id": variant.id, "quantity": 1}],
            "customer_name": "Test Customer", "phone": "01012345678",
            "email": "customer@example.com", "governorate": "Alexandria",
            "city": "Smouha", "address_line": "1 Test Street",
            "payment_method": "cod",
        }, customer=user)

        client = self.auth_client(token)
        orders = client.get("/api/my-orders/")
        self.assertEqual(orders.status_code, 200)
        results = orders.data["results"] if "results" in orders.data else orders.data
        self.assertEqual([o["code"] for o in results], [order.code])

        # Another customer sees none of these orders.
        other_token = self.register(email="other@example.com").data["token"]
        other_orders = self.auth_client(other_token).get("/api/my-orders/")
        other_results = other_orders.data["results"] \
            if "results" in other_orders.data else other_orders.data
        self.assertEqual(other_results, [])

        added = client.post("/api/wishlist/", {"product": product.id}, format="json")
        self.assertEqual(added.status_code, 201, added.data)
        self.assertEqual(client.get("/api/wishlist/").status_code, 200)
        # Guests cannot use either endpoint.
        self.assertEqual(APIClient().get("/api/my-orders/").status_code, 401)
        self.assertEqual(APIClient().get("/api/wishlist/").status_code, 401)


class OrderEmailTests(TestCase):
    def setUp(self):
        StoreSettings.load()
        product = Product.objects.create(name="Jackal Aqua", active=True, is_test=True)
        self.variant = ProductVariant.objects.create(
            product=product, sku="SKU-EMAIL-50", size_ml=50,
            price=Decimal("850"), stock=5, active=True)

    def checkout(self, email):
        return {
            "items": [{"type": "variant", "id": self.variant.id, "quantity": 1}],
            "customer_name": "Test Customer", "phone": "01012345678",
            "email": email, "governorate": "Alexandria", "city": "Smouha",
            "address_line": "1 Test Street", "payment_method": "cod",
        }

    def test_confirmation_email_sent_on_commit_when_email_present(self):
        mail.outbox.clear()
        with self.captureOnCommitCallbacks(execute=True):
            order, created = services.create_order(self.checkout("buyer@example.com"))
        self.assertTrue(created)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["buyer@example.com"])
        self.assertIn(order.code, mail.outbox[0].subject)
        self.assertIn("Cash on Delivery", mail.outbox[0].body)

    def test_no_email_when_customer_email_blank(self):
        mail.outbox.clear()
        with self.captureOnCommitCallbacks(execute=True):
            order, _ = services.create_order(self.checkout(""))
        self.assertEqual(Order.objects.get(pk=order.pk).email, "")
        self.assertEqual(len(mail.outbox), 0)
