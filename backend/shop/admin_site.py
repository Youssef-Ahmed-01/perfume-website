"""مونتو Admin home: a plain-English dashboard instead of Django's
default model list.

Cards are permission-aware: an employee only sees the numbers and
shortcuts for the parts of the store their role can use. Technical
models (audit log, stock history, wishlists, saved addresses, tokens)
never appear as main cards; they sit under "Advanced" for the owner
(and audit log for managers, who have view permission).
"""
from django.conf import settings
from django.contrib import admin
from django.db.models import Sum
from django.urls import reverse
from django.utils import timezone


class MontuAdminSite(admin.AdminSite):
    site_header = "مونتو Admin"
    site_title = "مونتو Admin"
    index_title = "What would you like to do today?"
    index_template = "admin/montu_index.html"
    # No technical model sidebar: the dashboard cards are the menu.
    # (The sidebar listed every model, including Advanced ones, on
    # every page and squeezed the order/stock tables.)
    enable_nav_sidebar = False
    # "View site" goes to the shop, not the backend root (404 locally).
    site_url = settings.FRONTEND_URL

    def index(self, request, extra_context=None):
        user = request.user
        today = timezone.localdate()

        def can(perm):
            return user.is_superuser or user.has_perm(perm)

        stats = {
            "can_orders": can("shop.view_order"),
            "can_products": can("shop.view_product"),
            "can_stock": can("shop.view_productvariant"),
            "can_offers": can("shop.view_offer"),
            "can_customers": can("shop.view_customerprofile"),
            "can_settings": can("shop.view_storesettings"),
            "can_reviews": can("shop.view_review"),
            "can_audit": can("shop.view_auditlog"),
            "can_search_logs": can("shop.view_searchlog"),
            "is_owner": user.is_superuser,
            "today_label": today.strftime("%A %d %B %Y"),
        }

        if stats["can_orders"] or stats["can_products"] or stats["can_offers"]:
            from .models import (Bundle, Offer, Order, Product,
                                 ProductVariant, Review, StoreSettings)

            if stats["can_orders"]:
                todays = Order.objects.filter(created_at__date=today)
                stats.update({
                    "orders_today": todays.count(),
                    "orders_pending": Order.objects.filter(
                        status=Order.Status.PENDING).count(),
                    "orders_to_ship": Order.objects.filter(status__in=[
                        Order.Status.CONFIRMED, Order.Status.PROCESSING]).count(),
                    "revenue_today": todays.exclude(status__in=[
                        Order.Status.CANCELLED, Order.Status.RETURNED,
                    ]).aggregate(total=Sum("total"))["total"] or 0,
                    "recent_orders": list(
                        Order.objects.order_by("-created_at")[:5]),
                })
            if stats["can_products"]:
                stats.update({
                    "products_active": Product.objects.filter(active=True).count(),
                    "products_test": Product.objects.filter(is_test=True).count(),
                    "bundles_active": Bundle.objects.filter(active=True).count(),
                })
            if stats["can_stock"]:
                low = (ProductVariant.objects.filter(active=True, stock__lte=3)
                       .select_related("product").order_by("stock", "product__name"))
                stats.update({
                    "low_stock_count": low.count(),
                    "low_stock": list(low[:8]),
                })
            if stats["can_offers"]:
                stats["offers_active"] = Offer.objects.filter(active=True).count()
            if stats["can_reviews"]:
                stats["reviews_waiting"] = Review.objects.filter(
                    approved=False).count()
            if stats["can_customers"]:
                from django.contrib.auth import get_user_model
                stats["customers_count"] = get_user_model().objects.filter(
                    is_staff=False).count()
            if stats["can_settings"]:
                settings_obj = StoreSettings.load()
                stats.update({
                    "store_settings": settings_obj,
                    "contacts_missing": not (
                        settings_obj.whatsapp or settings_obj.contact_email
                        or settings_obj.instagram or settings_obj.contact_phone),
                })

        # Offer presets: Django Admin pre-fills the add form from these
        # query parameters. Offers start switched OFF, so a preset can
        # never go live by accident.
        add_offer = reverse("admin:shop_offer_add")
        stats["offer_presets"] = [
            ("Buy 2 Get 1 free",
             f"{add_offer}?name=Buy+2+Get+1&offer_type=buy_x_get_y"
             "&buy_quantity=2&get_quantity=1&scope=all&active=0"),
            ("Buy 2 Get 2 free",
             f"{add_offer}?name=Buy+2+Get+2&offer_type=buy_x_get_y"
             "&buy_quantity=2&get_quantity=2&scope=all&active=0"),
            ("30% off when buying 2",
             f"{add_offer}?name=30%25+off+when+buying+2"
             "&offer_type=percent_at_qty&buy_quantity=2&percent=30"
             "&scope=all&active=0"),
            ("Flat 40% sale",
             f"{add_offer}?name=40%25+sale&offer_type=flat_percent"
             "&percent=40&scope=all&active=0"),
        ]

        extra_context = {**(extra_context or {}), "montu": stats}
        return super().index(request, extra_context=extra_context)
