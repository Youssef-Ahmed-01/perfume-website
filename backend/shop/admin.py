from django.contrib import admin

from .models import (Address, AuditLog, Bundle, BundleItem, Collection,
                     CustomerProfile, InventoryMovement, Offer, Order,
                     OrderItem, Product, ProductVariant, Review,
                     StoreSettings, WishlistItem)

admin.site.site_header = "ANPU Admin"
admin.site.site_title = "ANPU Admin"
admin.site.index_title = "Manage products, bundles, offers, orders and settings. No coupon codes — offers apply automatically."


class VariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "gender", "scent_family", "inspired_by", "active", "is_test"]
    list_filter = ["gender", "scent_family", "active", "is_test"]
    search_fields = ["name", "inspired_by", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    filter_horizontal = ["collections"]
    inlines = [VariantInline]


@admin.register(ProductVariant)
class VariantAdmin(admin.ModelAdmin):
    list_display = ["sku", "product", "size_ml", "price", "compare_at_price", "stock", "active"]
    list_filter = ["active", "size_ml"]
    search_fields = ["sku", "product__name"]


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "sort_order", "active"]
    prepopulated_fields = {"slug": ("name",)}


class BundleItemInline(admin.TabularInline):
    model = BundleItem
    extra = 1
    autocomplete_fields = ["variant"]


@admin.register(Bundle)
class BundleAdmin(admin.ModelAdmin):
    list_display = ["name", "price", "saving", "available_quantity", "active", "is_test"]
    list_filter = ["active", "is_test"]
    search_fields = ["name"]
    prepopulated_fields = {"slug": ("name",)}
    inlines = [BundleItemInline]


@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
    list_display = ["name", "offer_type", "scope", "active", "priority", "starts_at", "ends_at"]
    list_filter = ["offer_type", "scope", "active"]
    search_fields = ["name"]
    filter_horizontal = ["products"]
    fieldsets = [
        (None, {"fields": ["name", "offer_type", "active", "priority", "starts_at", "ends_at"]}),
        ("Offer numbers", {"fields": ["buy_quantity", "get_quantity", "percent"],
                           "description": "Buy 2 Get 1: type Buy X Get Y, buy=2, get=1. "
                                          "30% when buying 2: percent-at-quantity, buy=2, percent=30. "
                                          "Flat 40% sale: flat percent, percent=40."}),
        ("Scope", {"fields": ["scope", "products"],
                   "description": "All perfumes, only selected, or all except selected "
                                  "(set specific perfumes out of a sale). Bundles are always excluded."}),
    ]


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["product_name", "sku", "size_ml", "unit_price", "quantity",
                       "line_total", "bundle_contents_snapshot"]


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["code", "status", "payment_method", "payment_status",
                    "customer_name", "phone", "city", "governorate", "total", "created_at"]
    list_filter = ["status", "payment_method", "payment_status", "governorate"]
    search_fields = ["code", "customer_name", "phone", "email"]
    readonly_fields = ["code", "subtotal_before_offers", "offer_discount", "offer_snapshot",
                       "delivery_fee", "total", "idempotency_key", "stock_restored", "created_at"]
    inlines = [OrderItemInline]
    actions = ["mark_confirmed", "mark_shipped", "mark_delivered"]

    @admin.action(description="Mark confirmed")
    def mark_confirmed(self, request, queryset):
        queryset.filter(status=Order.Status.PENDING).update(status=Order.Status.CONFIRMED)

    @admin.action(description="Mark shipped")
    def mark_shipped(self, request, queryset):
        queryset.exclude(status__in=[Order.Status.DELIVERED, Order.Status.CANCELLED]).update(
            status=Order.Status.SHIPPED)

    @admin.action(description="Mark delivered (COD collected)")
    def mark_delivered(self, request, queryset):
        for order in queryset.exclude(status=Order.Status.CANCELLED):
            order.status = Order.Status.DELIVERED
            if order.payment_method == Order.PaymentMethod.COD:
                order.payment_status = Order.PaymentStatus.PAID
            order.save(update_fields=["status", "payment_status", "updated_at"])


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ["user", "role", "phone"]
    list_filter = ["role"]
    search_fields = ["user__username", "user__email", "phone"]


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ["customer", "city", "governorate", "is_default"]


@admin.register(InventoryMovement)
class InventoryMovementAdmin(admin.ModelAdmin):
    list_display = ["variant", "change", "reason", "order", "created_at"]
    list_filter = ["reason"]
    readonly_fields = ["variant", "change", "reason", "order", "note", "created_at"]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["product", "rating", "customer", "approved", "created_at"]
    list_filter = ["approved", "rating"]
    actions = ["approve_reviews"]

    @admin.action(description="Approve selected reviews")
    def approve_reviews(self, request, queryset):
        queryset.update(approved=True)


@admin.register(WishlistItem)
class WishlistAdmin(admin.ModelAdmin):
    list_display = ["customer", "product", "created_at"]


@admin.register(StoreSettings)
class StoreSettingsAdmin(admin.ModelAdmin):
    list_display = ["delivery_fee", "free_delivery_threshold", "delivery_estimate",
                    "card_payment_enabled"]
    fieldsets = [
        ("Delivery (figures not final until confirmed)",
         {"fields": ["delivery_fee", "free_delivery_threshold", "delivery_estimate"]}),
        ("Contact (leave empty until real details are provided)",
         {"fields": ["contact_email", "contact_phone", "whatsapp", "instagram"]}),
        ("Store", {"fields": ["announcement", "card_payment_enabled"],
                   "description": "Keep card payment off until Paymob is really connected."}),
    ]

    def has_add_permission(self, request):
        return not StoreSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ["action", "object_repr", "actor", "created_at"]
    readonly_fields = ["actor", "action", "object_repr", "details", "created_at"]
