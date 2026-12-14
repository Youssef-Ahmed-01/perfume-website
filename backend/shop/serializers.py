from rest_framework import serializers

from .models import (Bundle, Collection, Offer, Order, Product,
                     ProductVariant, Review, StoreSettings, WishlistItem)


class CollectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = ["id", "name", "slug", "description", "sort_order"]


class VariantSerializer(serializers.ModelSerializer):
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = ["id", "sku", "size_ml", "price", "compare_at_price", "stock", "in_stock", "active"]

    def get_in_stock(self, obj):
        return obj.stock > 0


class ProductSerializer(serializers.ModelSerializer):
    variants = VariantSerializer(many=True, read_only=True)
    collection_slugs = serializers.SerializerMethodField()
    gender_label = serializers.CharField(source="get_gender_display", read_only=True)
    scent_family_label = serializers.CharField(source="get_scent_family_display", read_only=True)
    approved_reviews = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "inspired_by", "quote", "description",
                  "notes_top", "notes_heart", "notes_base", "scent_family",
                  "scent_family_label", "gender", "gender_label", "collection_slugs",
                  "image_url", "image_notes_url", "image_box_url", "active",
                  "is_test", "variants", "approved_reviews"]

    def get_collection_slugs(self, obj):
        return obj.effective_collection_slugs

    def get_approved_reviews(self, obj):
        reviews = obj.reviews.filter(approved=True)[:20]
        return ReviewSerializer(reviews, many=True).data


class BundleItemSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField(source="variant.id")
    product_name = serializers.CharField(source="variant.product.name")
    product_slug = serializers.CharField(source="variant.product.slug")
    sku = serializers.CharField(source="variant.sku")
    size_ml = serializers.IntegerField(source="variant.size_ml")
    unit_price = serializers.DecimalField(source="variant.price", max_digits=10, decimal_places=2)
    quantity = serializers.IntegerField()


class BundleSerializer(serializers.ModelSerializer):
    items = BundleItemSerializer(many=True, read_only=True)
    components_total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    saving = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    available_quantity = serializers.IntegerField(read_only=True)

    class Meta:
        model = Bundle
        fields = ["id", "name", "slug", "description", "price", "image_url", "active",
                  "is_test", "items", "components_total", "saving", "available_quantity"]


class OfferSerializer(serializers.ModelSerializer):
    product_ids = serializers.PrimaryKeyRelatedField(
        source="products", many=True, read_only=True)

    class Meta:
        model = Offer
        fields = ["id", "name", "offer_type", "buy_quantity", "get_quantity", "percent",
                  "scope", "product_ids", "active", "starts_at", "ends_at", "priority"]


class StoreSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = ["delivery_fee", "free_delivery_threshold", "delivery_estimate",
                  "contact_email", "contact_phone", "whatsapp", "instagram",
                  "announcement", "card_payment_enabled"]


class OrderItemSerializer(serializers.Serializer):
    name = serializers.CharField(source="product_name")
    sku = serializers.CharField()
    size_ml = serializers.IntegerField(allow_null=True)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2)
    quantity = serializers.IntegerField()
    line_total = serializers.DecimalField(max_digits=12, decimal_places=2)
    bundle_contents = serializers.JSONField(source="bundle_contents_snapshot")


class CustomerOrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ["code", "status", "payment_method", "payment_status", "customer_name",
                  "phone", "email", "governorate", "city", "address_line",
                  "subtotal_before_offers", "offer_discount", "offer_snapshot",
                  "delivery_fee", "total", "created_at", "items"]


class ReviewSerializer(serializers.ModelSerializer):
    customer_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["id", "product", "rating", "title", "body", "approved",
                  "customer_name", "created_at"]
        read_only_fields = ["approved", "created_at"]

    def get_customer_name(self, obj):
        return obj.customer.first_name or "Verified buyer"


class WishlistSerializer(serializers.ModelSerializer):
    product_detail = ProductSerializer(source="product", read_only=True)

    class Meta:
        model = WishlistItem
        fields = ["id", "product", "product_detail", "created_at"]
