"""ANPU Admin: plain-English, role-aware, hard to break.

- Dashboard home: shop/admin_site.py + templates/admin/anpu_index.html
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
from django.contrib.auth.models import Group
from django.http import HttpResponse, HttpResponseRedirect
from django.urls import reverse

from . import services
from .admin_site import AnpuAdminSite
from .models import (Address, AuditLog, Bundle, BundleItem, Collection,
                     CustomerProfile, InventoryMovement, Offer, Order,
                     OrderItem, Product, ProductVariant, Review, SearchLog,
                     StoreSettings, WishlistItem)

site = AnpuAdminSite(name="admin")
User = get_user_model()


def _groups(user):
    return set(user.groups.values_list("name", flat=True))


def _is_manager_or_owner(user):
    return user.is_superuser or "ANPU Manager" in _groups(user)


class TechnicalModelAdmin(admin.ModelAdmin):
    """Hidden from the Admin home unless owner; permissions still apply
    to direct URLs (e.g. a manager may open the audit log)."""

    def has_module_permission(self, request):
        return request.user.is_superuser


# ------------------------------------------------------------------ users
class ProfileInline(admin.StackedInline):
    model = CustomerProfile
    extra = 0
    max_num = 1
    fields = ["role", "phone"]
    verbose_name = "ANPU profile (role label + phone)"
    verbose_name_plural = "ANPU profile (role label + phone)"


@admin.register(User, site=site)
class AnpuUserAdmin(UserAdmin):
    """People who can sign in. Employees: tick Staff, do NOT tick
    Superuser, add ONE ANPU group. Superuser is Youssef (owner) only.
    See docs/EMPLOYEES-AND-ADMINS.md."""

    list_display = ["username", "email", "first_name", "is_staff",
                    "is_superuser", "is_active", "group_names"]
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
            "fields": ["is_active", "is_staff", "is_superuser", "groups",
                       "user_permissions"],
            "description": "Employee = Active + Staff ticked, Superuser NOT "
                           "ticked, and ONE ANPU group (Manager / Order / "
                           "Inventory / Content). Superuser is the owner "
                           "(Youssef) only — it can do and see everything. "
                           "Leave individual permissions empty; the group "
                           "already contains the right ones. Untick Active "
                           "to switch a person off without deleting them.",
        }),
        ("Important dates", {"fields": ["last_login", "date_joined"]}),
    ]

    @admin.display(description="Groups (role)")
    def group_names(self, obj):
        return ", ".join(obj.groups.values_list("name", flat=True)) or "—"


@admin.register(Group, site=site)
class AnpuGroupAdmin(GroupAdmin):
    """Role groups. Normally you never edit these by hand — run
    `python manage.py setup_roles` to reset them to the ANPU defaults."""


# ------------------------------------------------------------------ catalogue
class VariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1
    fields = ["sku", "size_ml", "price", "compare_at_price", "stock", "active"]
    verbose_name = "Size, price & stock"
    verbose_name_plural = "Size, price & stock (launch is 50ml only)"


@admin.register(Product, site=site)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "gender", "scent_family", "inspired_by",
                    "sort_order", "active", "is_test"]
    list_editable = ["sort_order", "active"]
    list_filter = ["gender", "scent_family", "active", "is_test"]
    search_fields = ["name", "name_ar", "inspired_by", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    filter_horizontal = ["collections"]
    inlines = [VariantInline]
    list_per_page = 50
    fieldsets = [
        ("Perfume", {"fields": ["name", "slug", "inspired_by", "quote"],
                     "description": "Name is what customers see. Inspired-by is "
                                    "searchable in the shop."}),
        ("Arabic (العربية)", {
            "fields": ["name_ar", "quote_ar", "description_ar",
                       "notes_top_ar", "notes_heart_ar", "notes_base_ar"],
            "description": "What Arabic shoppers see. Name example: ANPU عود "
                           "(brand stays ANPU, descriptor in Arabic). Inspired-by "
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
                                   "Empty = ANPU placeholder bottle art. Replace "
                                   "test placeholders with real photos before launch."}),
    ]


@admin.register(ProductVariant, site=site)
class VariantAdmin(admin.ModelAdmin):
    list_display = ["product", "size_ml", "sku", "price", "compare_at_price",
                    "stock", "active"]
    list_filter = ["active", "size_ml"]
    search_fields = ["sku", "product__name"]
    list_per_page = 50
    ordering = ["product__name", "size_ml"]

    def get_list_editable(self, request):
        # Inventory staff update stock counts, not prices.
        if _is_manager_or_owner(request.user) or \
                "ANPU Content Staff" in _groups(request.user):
            return ["price", "stock", "active"]
        return ["stock"]

    def get_readonly_fields(self, request, obj=None):
        if _is_manager_or_owner(request.user) or \
                "ANPU Content Staff" in _groups(request.user):
            return []
        return ["product", "sku", "size_ml", "price", "compare_at_price", "active"]


@admin.register(Collection, site=site)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ["name", "name_ar", "slug", "sort_order", "active"]
    list_editable = ["sort_order", "active"]
    prepopulated_fields = {"slug": ("name",)}


class BundleItemInline(admin.TabularInline):
    model = BundleItem
    extra = 1
    autocomplete_fields = ["variant"]
    verbose_name = "Perfume in this bundle"
    verbose_name_plural = "Perfumes inside this bundle"


@admin.register(Bundle, site=site)
class BundleAdmin(admin.ModelAdmin):
    list_display = ["name", "price", "components_total_display", "saving",
                    "available_quantity", "active", "is_test"]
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

    @admin.display(description="Bought separately")
    def components_total_display(self, obj):
        return obj.components_total


class OfferForm(forms.ModelForm):
    class Meta:
        model = Offer
        fields = "__all__"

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
    form = OfferForm
    list_display = ["name", "offer_type", "scope", "active", "priority",
                    "starts_at", "ends_at"]
    list_editable = ["active", "priority"]
    list_filter = ["offer_type", "scope", "active"]
    search_fields = ["name"]
    filter_horizontal = ["products"]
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
                       "quantity", "line_total", "bundle_contents_snapshot"]
    fields = readonly_fields

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Order, site=site)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["code", "status", "payment_status", "customer_name",
                    "phone", "city", "governorate", "total", "created_at"]
    list_editable = ["status"]
    list_filter = ["status", "payment_method", "payment_status", "governorate"]
    search_fields = ["code", "customer_name", "phone", "email"]
    date_hierarchy = "created_at"
    list_per_page = 50
    inlines = [OrderItemInline]
    actions = ["mark_confirmed", "mark_shipped", "mark_delivered",
               "mark_cancelled", "export_csv"]
    readonly_fields = ["code", "payment_method", "subtotal_before_offers",
                       "offer_discount", "offer_snapshot", "delivery_fee",
                       "total", "idempotency_key", "stock_restored",
                       "created_at", "updated_at"]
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
                       "offer_snapshot", "delivery_fee", "total"]}),
        ("Internal", {"fields": ["internal_notes", "stock_restored",
                                 "idempotency_key", "created_at", "updated_at"],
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
            readonly += ["customer", "customer_name", "phone", "email",
                         "governorate", "city", "address_line",
                         "delivery_instructions", "payment_status"]
        return readonly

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
        response["Content-Disposition"] = 'attachment; filename="anpu-orders.csv"'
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
    list_display = ["user", "user_email", "role", "phone", "is_staff_display"]
    list_filter = ["role"]
    search_fields = ["user__username", "user__email", "phone"]

    @admin.display(description="Email")
    def user_email(self, obj):
        return obj.user.email

    @admin.display(description="Staff?", boolean=True)
    def is_staff_display(self, obj):
        return obj.user.is_staff

    def get_readonly_fields(self, request, obj=None):
        # The role label must match the employee group; only the owner
        # changes it (together with the group, see EMPLOYEES doc).
        return [] if request.user.is_superuser else ["user", "role"]


@admin.register(Review, site=site)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["product", "rating", "customer", "approved", "created_at"]
    list_editable = ["approved"]
    list_filter = ["approved", "rating"]
    search_fields = ["product__name", "title", "body"]
    readonly_fields = ["customer", "product", "order_item", "rating",
                       "title", "body", "created_at", "updated_at"]
    actions = ["approve_reviews", "unapprove_reviews"]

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
class StoreSettingsAdmin(admin.ModelAdmin):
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
    list_display = ["customer", "city", "governorate", "is_default"]


@admin.register(InventoryMovement, site=site)
class InventoryMovementAdmin(TechnicalModelAdmin):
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
    list_display = ["customer", "product", "created_at"]


@admin.register(SearchLog, site=site)
class SearchLogAdmin(TechnicalModelAdmin):
    """What customers searched for and did not find."""
    list_display = ["term", "created_at"]
    search_fields = ["term"]
    readonly_fields = ["term", "created_at", "updated_at"]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(AuditLog, site=site)
class AuditLogAdmin(TechnicalModelAdmin):
    list_display = ["action", "object_repr", "actor", "created_at"]
    list_filter = ["action"]
    search_fields = ["action", "object_repr"]
    readonly_fields = ["actor", "action", "object_repr", "details",
                       "created_at", "updated_at"]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
