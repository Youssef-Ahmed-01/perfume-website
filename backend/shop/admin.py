"""مونتو Admin: plain-English, role-aware, hard to break.

- Dashboard home: shop/admin_site.py + templates/admin/montu_index.html
- Order status changes always go through services.set_order_status /
  cancel_order, so cancelling restores stock exactly once even when
  edited inline in the order list or with bulk actions.
- Technical models are hidden from the Admin home for non-owners
  (has_module_permission); direct links still respect permissions.
- Employee groups/permissions: shop/roles.py (setup_roles command).
"""
import csv

from django import forms
from django.contrib import admin, messages
from django.contrib.auth import get_user_model
from django.contrib.auth.admin import GroupAdmin, UserAdmin
from django.contrib.auth.forms import AdminUserCreationForm
from django.db import models
from django.contrib.auth.models import Group
from django.http import HttpResponse, HttpResponseRedirect
from django.urls import reverse

from . import services
from .admin_site import MontuAdminSite
from .models import (Address, AuditLog, Bundle, BundleItem, Collection,
                     CustomerProfile, InventoryMovement, Offer, Order,
                     OrderItem, Product, ProductVariant, Review, SearchLog,
                     StoreSettings, WishlistItem)

site = MontuAdminSite(name="admin")
User = get_user_model()


def _groups(user):
    return set(user.groups.values_list("name", flat=True))


def _is_manager_or_owner(user):
    return user.is_superuser or "مونتو Manager" in _groups(user)


class TechnicalModelAdmin(admin.ModelAdmin):
    """Hidden from the Admin home unless owner; permissions still apply
    to direct URLs (e.g. a manager may open the audit log)."""

    def has_module_permission(self, request):
        return request.user.is_superuser


class PlainLabelsMixin:
    """Plain-English field labels (e.g. "Name (Arabic)", not "Name ar")
    without changing model fields or needing a migration."""

    montu_labels = {}
    montu_help_texts = {}

    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        for name, label in self.montu_labels.items():
            if name in form.base_fields:
                form.base_fields[name].label = label
        for name, text in self.montu_help_texts.items():
            if name in form.base_fields:
                form.base_fields[name].help_text = text
        return form


def _money(value):
    """920.00 -> "920", 920.50 -> "920.50" (EGP amounts read plainly)."""
    text = f"{value:.2f}"
    return text[:-3] if text.endswith(".00") else text


# ------------------------------------------------------------------ users
class MontuUserCreationForm(AdminUserCreationForm):
    """Add-employee form without Django's technical
    "Password-based authentication / LDAP" choice."""

    usable_password = None


class ProfileInline(admin.StackedInline):
    model = CustomerProfile
    extra = 0
    max_num = 1
    fields = ["role", "phone"]
    verbose_name = "مونتو profile (role label + phone)"
    verbose_name_plural = "مونتو profile (role label + phone)"


@admin.register(User, site=site)
class MontuUserAdmin(PlainLabelsMixin, UserAdmin):
    montu_title = "Team (users)"
    add_form = MontuUserCreationForm
    add_fieldsets = [
        (None, {"classes": ["wide"],
                "fields": ["username", "password1", "password2"]}),
    ]
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    formfield_overrides = {
        models.ManyToManyField: {"widget": forms.CheckboxSelectMultiple},
    }
    montu_help_texts = {
        "is_active": "Untick to switch a person off without deleting them.",
        "is_staff": "Ticked = this person can sign in to Admin.",
        "is_superuser": "Owner only (Youssef). Never tick for an employee.",
        "groups": "Pick ONE MONTU role group for an employee.",
        "user_permissions": "Leave empty — the role group already has the "
                            "right permissions.",
    }
    """People who can sign in. Employees: tick Staff, do NOT tick
    Superuser, add ONE MONTU group. Superuser is Youssef (owner) only.
    See docs/EMPLOYEES-AND-ADMINS.md."""

    list_display = ["username", "email", "group_names", "staff_display",
                    "owner_display", "active_display"]
    list_filter = ["is_staff", "is_superuser", "is_active", "groups"]
    search_fields = ["username", "email", "first_name", "last_name"]
    inlines = [ProfileInline]
    fieldsets = [
        ("Sign-in", {"fields": ["username", "password"],
                     "description": "Username is what this person types on the "
                                    "Admin login page. Keep it simple, e.g. "
                                    "their first name."}),
        ("Personal info", {"fields": ["first_name", "last_name", "email"]}),
        ("Employee access", {
            "fields": ["is_active", "is_staff", "is_superuser", "groups"],
            "description": "Employee = Active + Staff ticked, Superuser NOT "
                           "ticked, and ONE MONTU group (Manager / Order / "
                           "Inventory / Content). Superuser is the owner "
                           "(Youssef) only — it can do and see everything. "
                           "Untick Active to switch a person off without "
                           "deleting them.",
        }),
        ("Advanced individual permissions (leave empty)", {
            "fields": ["user_permissions"],
            "classes": ["collapse"],
            "description": "The role group already contains the right "
                           "permissions. Only touch this if you know "
                           "exactly why.",
        }),
        ("Important dates", {"fields": ["last_login", "date_joined"]}),
    ]

    @admin.display(description="Groups (role)")
    def group_names(self, obj):
        return ", ".join(obj.groups.values_list("name", flat=True)) or "—"

    @admin.display(description="Staff (Admin login)", boolean=True)
    def staff_display(self, obj):
        return obj.is_staff

    @admin.display(description="Owner", boolean=True)
    def owner_display(self, obj):
        return obj.is_superuser

    @admin.display(description="Active", boolean=True)
    def active_display(self, obj):
        return obj.is_active

    def get_inline_instances(self, request, obj=None):
        # The profile is filled in after the login exists
        # (Save and continue editing), not on the add page.
        if obj is None:
            return []
        return super().get_inline_instances(request, obj)


@admin.register(Group, site=site)
class MontuGroupAdmin(GroupAdmin):
    """Role groups are fixed in code (shop/roles.py) and refreshed on
    every start, so they are view-only here. To change what a role can
    do, the code changes — see docs/EMPLOYEES-AND-ADMINS.md."""

    montu_title = "Role groups"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    list_display = ["name", "what_they_can_do"]
    fields = ["name"]
    readonly_fields = ["name"]

    ROLE_SUMMARY = {
        "مونتو Manager": "Runs the store: perfumes, offers, orders, "
                        "settings, reviews. Cannot manage users.",
        "مونتو Order Staff": "Orders only: confirm, ship, deliver, cancel, "
                            "export. Cannot edit prices or offers.",
        "مونتو Inventory Staff": "Stock counts only. Cannot see orders or "
                                "change prices.",
        "مونتو Content Staff": "Perfume pages, bundles and reviews. "
                              "Cannot see orders, offers or settings.",
    }

    @admin.display(description="What this role can do")
    def what_they_can_do(self, obj):
        return self.ROLE_SUMMARY.get(obj.name, "—")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


# ------------------------------------------------------------------ catalogue
class VariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1

    def get_extra(self, request, obj=None, **kwargs):
        # One empty row when adding a perfume; none when editing
        # (launch is 50ml only, "Add another" is still there).
        return 1 if obj is None else 0
    fields = ["sku", "size_ml", "price", "compare_at_price", "stock", "active"]
    verbose_name = "Size, price & stock"
    verbose_name_plural = "Size, price & stock (launch is 50ml only)"


@admin.register(Product, site=site)
class ProductAdmin(PlainLabelsMixin, admin.ModelAdmin):
    montu_title = "Perfumes"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    formfield_overrides = {
        models.ManyToManyField: {"widget": forms.CheckboxSelectMultiple},
    }
    montu_labels = {
        "slug": "Web address (slug)",
        "name_ar": "Name (Arabic)",
        "quote_ar": "Quote (Arabic)",
        "description_ar": "Description (Arabic)",
        "notes_top_ar": "Top notes (Arabic)",
        "notes_heart_ar": "Heart notes (Arabic)",
        "notes_base_ar": "Base notes (Arabic)",
        "image_url": "Bottle photo link",
        "image_notes_url": "Notes photo link",
        "image_box_url": "Box photo link",
    }
    list_display = ["name", "gender", "scent_family", "inspired_by",
                    "sort_order", "active", "is_test"]
    list_editable = ["sort_order", "active"]
    list_filter = ["gender", "scent_family", "active", "is_test"]
    search_fields = ["name", "name_ar", "inspired_by", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    inlines = [VariantInline]
    list_per_page = 50
    fieldsets = [
        ("Perfume", {"fields": ["name", "slug", "inspired_by", "quote"],
                     "description": "Name is what customers see. Inspired-by is "
                                    "searchable in the shop."}),
        ("Arabic (العربية)", {
            "fields": ["name_ar", "quote_ar", "description_ar",
                       "notes_top_ar", "notes_heart_ar", "notes_base_ar"],
            "description": "What Arabic shoppers see. Name example: MONTU عود "
                           "(brand stays MONTU, descriptor in Arabic). Inspired-by "
                           "stays in Latin letters. Empty Arabic fields fall back "
                           "to English, so fill them before launch."}),
        ("Description & notes", {
            "fields": ["description", "notes_top", "notes_heart", "notes_base"],
            "description": "Only write notes/claims that are true for the real "
                           "perfume. Leave empty rather than inventing."}),
        ("Where it appears", {"fields": ["gender", "scent_family", "collections",
                                         "sort_order", "active", "is_test"],
                              "description": "Unisex perfumes automatically appear "
                                             "in Men's, Women's and Unisex. Colour "
                                             "in the shop comes from the scent "
                                             "family. Untick Active to hide a "
                                             "perfume without deleting it."}),
        ("Photos", {"fields": ["image_url", "image_notes_url", "image_box_url"],
                    "description": "Paste https photo links (bottle / notes / box). "
                                   "Empty = MONTU placeholder bottle art. Replace "
                                   "test placeholders with real photos before launch."}),
    ]


@admin.register(ProductVariant, site=site)
class VariantAdmin(admin.ModelAdmin):
    """Stock & prices list. Price, stock and Active are editable right
    in the list (then press Save). Inventory staff may only change the
    stock count — price/Active are disabled for them in the list form
    and read-only on the detail page."""

    montu_title = "Stock & prices"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    # Stock first so it is visible on a phone without scrolling.
    list_display = ["perfume_name", "stock", "price", "active",
                    "size_ml", "sku", "compare_at_price"]
    list_editable = ["price", "stock", "active"]
    list_filter = ["active"]
    search_fields = ["sku", "product__name"]
    list_per_page = 50
    ordering = ["product__name", "size_ml"]

    @admin.display(description="Perfume", ordering="product__name")
    def perfume_name(self, obj):
        return obj.product.name

    def has_add_permission(self, request):
        # Sizes are added on the perfume page, not standalone.
        return False

    def get_changelist_formset(self, request, **kwargs):
        formset = super().get_changelist_formset(request, **kwargs)
        if not (_is_manager_or_owner(request.user)
                or "مونتو Content Staff" in _groups(request.user)):
            for field in ("price", "active"):
                formset.form.base_fields[field].disabled = True
        return formset

    def get_readonly_fields(self, request, obj=None):
        if _is_manager_or_owner(request.user) or \
                "مونتو Content Staff" in _groups(request.user):
            return []
        return ["product", "sku", "size_ml", "price", "compare_at_price", "active"]


@admin.register(Collection, site=site)
class CollectionAdmin(PlainLabelsMixin, admin.ModelAdmin):
    montu_title = "Collections"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    montu_labels = {"name_ar": "Name (Arabic)",
                   "slug": "Web address (slug)"}
    list_display = ["name", "name_ar_display", "slug", "sort_order",
                    "active"]
    list_editable = ["sort_order", "active"]
    prepopulated_fields = {"slug": ("name",)}

    @admin.display(description="Name (Arabic)")
    def name_ar_display(self, obj):
        return obj.name_ar


class BundleItemInline(admin.TabularInline):
    model = BundleItem
    extra = 1

    def get_extra(self, request, obj=None, **kwargs):
        return 3 if obj is None else 0
    autocomplete_fields = ["variant"]
    verbose_name = "Perfume in this bundle"
    verbose_name_plural = "Perfumes inside this bundle"


@admin.register(Bundle, site=site)
class BundleAdmin(PlainLabelsMixin, admin.ModelAdmin):
    montu_title = "Bundles"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    montu_labels = {
        "name_ar": "Name (Arabic)",
        "description_ar": "Description (Arabic)",
        "slug": "Web address (slug)",
        "price": "Bundle price (EGP)",
        "image_url": "Bundle photo link",
    }
    list_display = ["name", "price_display", "components_total_display",
                    "saving_display", "available_quantity", "active",
                    "is_test"]
    list_editable = ["active"]
    list_filter = ["active", "is_test"]
    search_fields = ["name", "name_ar"]
    prepopulated_fields = {"slug": ("name",)}
    inlines = [BundleItemInline]
    readonly_fields = ["components_total_display", "saving", "available_quantity"]
    fieldsets = [
        ("Bundle", {"fields": ["name", "name_ar", "slug", "description",
                               "description_ar", "price",
                               "components_total_display", "saving",
                               "available_quantity", "active", "is_test"],
                    "description": "Bundle stock is automatic: it is limited by "
                                   "the perfume inside with the least stock. "
                                   "Bundles are never discounted by offers."}),
        ("Photo", {"fields": ["image_url"],
                   "description": "Empty = placeholder art until a real set "
                                  "photo exists."}),
    ]

    @admin.display(description="Price (EGP)", ordering="price")
    def price_display(self, obj):
        return _money(obj.price)

    @admin.display(description="Bought separately (EGP)")
    def components_total_display(self, obj):
        return _money(obj.components_total)

    @admin.display(description="Saving (EGP)")
    def saving_display(self, obj):
        return _money(obj.saving)


class OfferForm(forms.ModelForm):
    class Meta:
        model = Offer
        fields = "__all__"
        labels = {
            "name_ar": "Name (Arabic)",
            "active": "Active (live in the shop)",
            "starts_at": "Starts (optional)",
            "ends_at": "Ends (optional)",
            "buy_quantity": "Buy quantity",
            "get_quantity": "Get free quantity",
            "percent": "Percent (%)",
            "scope": "Which perfumes",
            "products": "Perfumes (only for the selected/except scopes)",
        }
        widgets = {"products": forms.CheckboxSelectMultiple}

    def clean(self):
        cleaned = super().clean()
        scope = cleaned.get("scope")
        products = cleaned.get("products")
        if scope in (Offer.Scope.ONLY_SELECTED,
                     Offer.Scope.ALL_EXCEPT_SELECTED) and not products:
            self.add_error(
                "products",
                "Choose at least one perfume for this scope, or set the "
                "scope to All perfumes.")
        return cleaned


@admin.register(Offer, site=site)
class OfferAdmin(admin.ModelAdmin):
    montu_title = "Offers"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    form = OfferForm

    def get_changeform_initial_data(self, request):
        # Preset links pre-fill the form switched OFF (?active=0).
        # Django would treat the string "0" as truthy and tick Active,
        # so parse it properly: a new offer never starts live.
        initial = super().get_changeform_initial_data(request)
        initial["active"] = str(initial.get("active", "")).lower() in (
            "1", "true", "yes", "on")
        return initial
    list_display = ["name", "offer_type", "scope", "active", "priority",
                    "starts_at", "ends_at"]
    list_editable = ["active", "priority"]
    list_filter = ["offer_type", "scope", "active"]
    search_fields = ["name"]
    fieldsets = [
        ("Offer", {"fields": ["name", "name_ar", "offer_type", "active", "priority",
                              "starts_at", "ends_at"],
                   "description": "Offers apply automatically — there are NO "
                                  "coupon codes. Create the offer switched OFF, "
                                  "check it in the cart, then tick Active. "
                                  "Priority: lower number runs first; one perfume "
                                  "is never discounted twice. Dates are optional."}),
        ("Offer numbers", {
            "fields": ["buy_quantity", "get_quantity", "percent"],
            "description": "Buy 2 Get 1: type = Buy X Get Y free, buy 2, get 1 "
                           "(cheapest perfume is free). 30% off when buying 2: "
                           "type = Percent off at quantity, buy 2, percent 30. "
                           "Flat 40% sale: type = Flat percent sale, percent 40."}),
        ("Which perfumes?", {
            "fields": ["scope", "products"],
            "description": "All perfumes / Only selected perfumes / All EXCEPT "
                           "selected (use this to keep specific perfumes out of "
                           "a sale). Bundles are always excluded from offers."}),
    ]


# ------------------------------------------------------------------ orders
class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    can_delete = False
    readonly_fields = ["product_name", "sku", "size_ml", "unit_price",
                       "quantity", "line_total"]
    fields = readonly_fields

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Order, site=site)
class OrderAdmin(admin.ModelAdmin):
    montu_title = "Orders"
    # Total early so it is visible on a phone without scrolling.
    list_display = ["code", "status", "total_display", "phone",
                    "customer_name", "city", "governorate",
                    "payment_status", "created_at"]
    list_editable = ["status"]
    list_filter = ["status", "payment_status", "governorate"]
    search_fields = ["code", "customer_name", "phone", "email"]
    list_per_page = 50
    inlines = [OrderItemInline]
    actions = ["mark_confirmed", "mark_shipped", "mark_delivered",
               "mark_cancelled", "export_csv"]
    # Technical fields (idempotency key, offer snapshot JSON, stock
    # flag) are never shown in Admin.
    readonly_fields = ["code", "customer", "payment_method",
                       "subtotal_before_offers", "offer_discount",
                       "delivery_fee", "total", "created_at", "updated_at"]
    fieldsets = [
        ("Status & payment", {
            "fields": ["code", "status", "payment_method", "payment_status"],
            "description": "Move orders forward: Pending → Confirmed → "
                           "Processing → Shipped → Delivered. Cancelling "
                           "restores stock automatically. Delivered marks "
                           "Cash on Delivery as paid/collected."}),
        ("Customer", {"fields": ["customer", "customer_name", "phone", "email"]}),
        ("Delivery", {"fields": ["governorate", "city", "address_line",
                                 "delivery_instructions"]}),
        ("Money (automatic, cannot be edited)", {
            "fields": ["subtotal_before_offers", "offer_discount",
                       "delivery_fee", "total"]}),
        ("Internal notes", {"fields": ["internal_notes", "created_at",
                                       "updated_at"],
                            "classes": ["collapse"]}),
    ]

    def has_add_permission(self, request):
        # Orders are created by checkout (stock + totals are automatic).
        return False

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser

    def get_readonly_fields(self, request, obj=None):
        readonly = list(self.readonly_fields)
        if not _is_manager_or_owner(request.user):
            # Order staff change status + internal notes only; customer
            # details and money stay read-only so nothing is mistyped.
            readonly += ["customer_name", "phone", "email",
                         "governorate", "city", "address_line",
                         "delivery_instructions", "payment_status"]
        return readonly

    @admin.display(description="Total (EGP)", ordering="total")
    def total_display(self, obj):
        return _money(obj.total)

    def get_actions(self, request):
        # No bulk delete: cancel orders instead (stock goes back).
        actions = super().get_actions(request)
        actions.pop("delete_selected", None)
        return actions

    def save_model(self, request, obj, form, change):
        if change and "status" in form.changed_data:
            new_status = obj.status
            obj.status = Order.objects.get(pk=obj.pk).status
            super().save_model(request, obj, form, change)
            try:
                services.set_order_status(obj, new_status, actor=request.user)
            except services.ShopError as exc:
                self.message_user(request, exc.message, level=messages.ERROR)
            return
        super().save_model(request, obj, form, change)

    def save_formset(self, request, form, formset, change):
        # Inline status editing in the order list.
        pending = []
        if formset.model is Order:
            for inline_form in formset.forms:
                if "status" in inline_form.changed_data and inline_form.instance.pk:
                    pending.append((inline_form.instance.pk,
                                    inline_form.cleaned_data["status"]))
                    inline_form.instance.status = Order.objects.get(
                        pk=inline_form.instance.pk).status
        super().save_formset(request, form, formset, change)
        for pk, new_status in pending:
            try:
                services.set_order_status(
                    Order.objects.get(pk=pk), new_status, actor=request.user)
            except services.ShopError as exc:
                self.message_user(request, exc.message, level=messages.ERROR)

    def _bulk_status(self, request, queryset, new_status, verb):
        done, skipped = 0, []
        for order in queryset:
            try:
                services.set_order_status(order, new_status, actor=request.user)
                done += 1
            except services.ShopError as exc:
                skipped.append(f"{order.code}: {exc.message}")
        if done:
            self.message_user(request, f"{done} order(s) {verb}.")
        for reason in skipped[:5]:
            self.message_user(request, reason, level=messages.WARNING)

    @admin.action(description="Mark confirmed (phoned the customer)")
    def mark_confirmed(self, request, queryset):
        self._bulk_status(request, queryset, Order.Status.CONFIRMED, "confirmed")

    @admin.action(description="Mark shipped (with the courier)")
    def mark_shipped(self, request, queryset):
        self._bulk_status(request, queryset, Order.Status.SHIPPED, "shipped")

    @admin.action(description="Mark delivered (Cash on Delivery collected)")
    def mark_delivered(self, request, queryset):
        self._bulk_status(request, queryset, Order.Status.DELIVERED, "delivered")

    @admin.action(description="Cancel orders (stock goes back automatically)")
    def mark_cancelled(self, request, queryset):
        self._bulk_status(request, queryset, Order.Status.CANCELLED, "cancelled")

    @admin.action(description="Export selected orders to CSV (Excel)")
    def export_csv(self, request, queryset):
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="montu-orders.csv"'
        writer = csv.writer(response)
        writer.writerow(["Order code", "Date", "Status", "Payment status",
                         "Customer", "Phone", "Email", "Governorate", "City",
                         "Address", "Items", "Subtotal before offers",
                         "Offer discount", "Delivery", "Total EGP"])
        for order in queryset.prefetch_related("items"):
            writer.writerow([
                order.code, order.created_at.isoformat(), order.status,
                order.payment_status, order.customer_name, order.phone,
                order.email, order.governorate, order.city,
                order.address_line,
                "; ".join(f"{i.quantity} x {i.product_name}"
                          for i in order.items.all()),
                order.subtotal_before_offers, order.offer_discount,
                order.delivery_fee, order.total])
        return response


# ------------------------------------------------------------------ people & content
@admin.register(CustomerProfile, site=site)
class CustomerProfileAdmin(admin.ModelAdmin):
    """Shopper accounts only. Staff/owner profiles live under Team,
    so the owner never shows up here as a "customer"."""

    montu_title = "Customers"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    list_display = ["user", "user_email", "phone"]
    search_fields = ["user__username", "user__email", "phone"]

    def get_queryset(self, request):
        return super().get_queryset(request).filter(user__is_staff=False)

    def has_add_permission(self, request):
        # Accounts are created by signing up in the shop.
        return False

    @admin.display(description="Email")
    def user_email(self, obj):
        return obj.user.email

    def get_readonly_fields(self, request, obj=None):
        # The role label must match the employee group; only the owner
        # changes it (together with the group, see EMPLOYEES doc).
        return [] if request.user.is_superuser else ["user", "role"]


@admin.register(Review, site=site)
class ReviewAdmin(admin.ModelAdmin):
    montu_title = "Reviews"
    list_display = ["product", "rating", "review_text", "customer",
                    "approved", "created_at"]
    list_editable = ["approved"]
    list_filter = ["approved", "rating"]
    search_fields = ["product__name", "title", "body"]
    readonly_fields = ["customer", "product", "order_item", "rating",
                       "title", "body", "created_at", "updated_at"]
    actions = ["approve_reviews", "unapprove_reviews"]

    @admin.display(description="Review")
    def review_text(self, obj):
        text = f"{obj.title} — {obj.body}".strip(" —")
        return text[:90] + ("…" if len(text) > 90 else "")

    def get_actions(self, request):
        actions = super().get_actions(request)
        actions.pop("delete_selected", None)
        return actions

    def has_add_permission(self, request):
        return False  # reviews only come from delivered orders

    @admin.action(description="Approve selected reviews (show in shop)")
    def approve_reviews(self, request, queryset):
        self.message_user(
            request, f"{queryset.update(approved=True)} review(s) approved.")

    @admin.action(description="Hide selected reviews")
    def unapprove_reviews(self, request, queryset):
        self.message_user(
            request, f"{queryset.update(approved=False)} review(s) hidden.")


@admin.register(StoreSettings, site=site)
class StoreSettingsAdmin(PlainLabelsMixin, admin.ModelAdmin):
    montu_title = "Store settings"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    montu_labels = {
        "delivery_fee": "Delivery fee (EGP)",
        "free_delivery_threshold": "Free delivery over (EGP, after offers)",
        "delivery_estimate_ar": "Delivery estimate (Arabic)",
        "whatsapp": "WhatsApp number",
        "announcement_ar": "Announcement (Arabic)",
        "card_payment_enabled": "Card payment on (Paymob)",
    }
    list_display = ["delivery_fee", "free_delivery_threshold",
                    "delivery_estimate", "card_payment_enabled"]
    fieldsets = [
        ("Delivery (figures NOT final until courier price is confirmed)", {
            "fields": ["delivery_fee", "free_delivery_threshold",
                       "delivery_estimate", "delivery_estimate_ar"],
            "description": "Currently 70 EGP, free over 2,000 EGP after offers. "
                           "Do not treat these as final until the delivery "
                           "method/price is decided."}),
        ("Contact (leave empty until real details are provided)", {
            "fields": ["contact_email", "contact_phone", "whatsapp", "instagram"],
            "description": "Empty is better than wrong: the shop hides contact "
                           "details until real ones are entered here."}),
        ("Store", {"fields": ["announcement", "announcement_ar", "card_payment_enabled"],
                   "description": "Announcement = optional top bar message. "
                                  "Card payment stays OFF until Paymob is "
                                  "really connected; Cash on Delivery is the "
                                  "only live payment method."}),
    ]

    def changelist_view(self, request, extra_context=None):
        # One settings page only: go straight to the form.
        obj = StoreSettings.load()
        return HttpResponseRedirect(reverse(
            "admin:shop_storesettings_change", args=[obj.pk]))

    def has_add_permission(self, request):
        return not StoreSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


# ------------------------------------------------------------------ advanced
@admin.register(Address, site=site)
class AddressAdmin(TechnicalModelAdmin):
    montu_title = "Saved addresses"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    list_display = ["customer", "city", "governorate", "is_default"]

    def has_add_permission(self, request):
        return False


@admin.register(InventoryMovement, site=site)
class InventoryMovementAdmin(TechnicalModelAdmin):
    montu_title = "Stock history"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    list_display = ["variant", "change", "reason", "order", "created_at"]
    list_filter = ["reason"]
    readonly_fields = ["variant", "change", "reason", "order", "note",
                       "created_at", "updated_at"]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(WishlistItem, site=site)
class WishlistAdmin(TechnicalModelAdmin):
    montu_title = "Wishlists"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    list_display = ["customer", "product", "created_at"]

    def has_add_permission(self, request):
        return False


@admin.register(SearchLog, site=site)
class SearchLogAdmin(TechnicalModelAdmin):
    """What customers searched for and did not find. Useful for
    deciding which inspired-by names to add. Bulk delete clears it."""

    montu_title = "Searches with no results"
    list_display = ["term", "created_at"]
    ordering = ["-created_at"]
    search_fields = ["term"]
    readonly_fields = ["term", "created_at", "updated_at"]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(AuditLog, site=site)
class AuditLogAdmin(TechnicalModelAdmin):
    montu_title = "Audit log"
    actions = None  # no bulk actions (simple, nothing to delete by accident)
    list_display = ["action_display", "object_repr", "actor_display",
                    "created_at"]
    list_filter = ["action"]
    search_fields = ["action", "object_repr"]
    readonly_fields = ["actor", "action", "object_repr", "details",
                       "created_at", "updated_at"]

    ACTION_LABELS = {
        "order.created": "Order created",
        "order.cancelled": "Order cancelled",
        
    }

    @admin.display(description="What happened", ordering="action")
    def action_display(self, obj):
        return self.ACTION_LABELS.get(
            obj.action, obj.action.replace(".", " ").replace("_", " ").capitalize())

    @admin.display(description="Who")
    def actor_display(self, obj):
        return obj.actor or "Shop (customer checkout)"

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
