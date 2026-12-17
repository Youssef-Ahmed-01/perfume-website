import secrets
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils.text import slugify


class TimeStamped(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Collection(TimeStamped):
    name = models.CharField(max_length=80, unique=True)  # Men's / Women's / Unisex
    name_ar = models.CharField(max_length=80, blank=True, help_text="Arabic name shown in the Arabic shop.")
    slug = models.SlugField(max_length=80, unique=True)
    description = models.TextField(blank=True)
    description_ar = models.TextField(blank=True, help_text="Arabic description.")
    sort_order = models.PositiveIntegerField(default=0)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name = "Collection"
        verbose_name_plural = "Collections (Men's / Women's / Unisex)"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(TimeStamped):
    class Gender(models.TextChoices):
        MENS = "mens", "Men's"
        WOMENS = "womens", "Women's"
        UNISEX = "unisex", "Unisex"

    class ScentFamily(models.TextChoices):
        FRESH = "fresh", "Fresh"
        FLORAL = "floral", "Floral"
        WOODY_OUD = "woody_oud", "Woody / Oud"
        WARM_SWEET = "warm_sweet", "Warm & Sweet"
        MUSK_CLEAN = "musk_clean", "Musk / Clean"
        SPICE = "spice", "Spice"
        NIGHT = "night", "For the Night"

    name = models.CharField(max_length=160)
    name_ar = models.CharField(max_length=160, blank=True, help_text="Arabic name, e.g. MONTU عود. Searchable in Arabic. Leave empty to show the English name in both languages.")
    slug = models.SlugField(max_length=180, unique=True, blank=True)
    inspired_by = models.CharField(max_length=160, blank=True, help_text="Inspired-by perfume name; searchable. Kept in Latin letters in both languages.")
    quote = models.CharField(max_length=255, blank=True)
    quote_ar = models.CharField(max_length=255, blank=True, help_text="Arabic quote.")
    description = models.TextField(blank=True)
    description_ar = models.TextField(blank=True, help_text="Arabic description.")
    notes_top = models.CharField(max_length=255, blank=True)
    notes_heart = models.CharField(max_length=255, blank=True)
    notes_base = models.CharField(max_length=255, blank=True)
    notes_top_ar = models.CharField(max_length=255, blank=True, help_text="Arabic top notes.")
    notes_heart_ar = models.CharField(max_length=255, blank=True, help_text="Arabic heart notes.")
    notes_base_ar = models.CharField(max_length=255, blank=True, help_text="Arabic base notes.")
    scent_family = models.CharField(max_length=30, choices=ScentFamily.choices, default=ScentFamily.FRESH)
    gender = models.CharField(max_length=10, choices=Gender.choices, default=Gender.UNISEX)
    collections = models.ManyToManyField(Collection, blank=True, related_name="products")
    # Placeholder image URLs/paths only until real photos are supplied.
    image_url = models.URLField(blank=True, help_text="Main bottle photo link (https://...). Leave empty to show the MONTU placeholder bottle art.")
    image_notes_url = models.URLField(blank=True)
    image_box_url = models.URLField(blank=True)
    active = models.BooleanField(default=True, help_text="Ticked = visible in the shop. Untick to hide without deleting.")
    sort_order = models.PositiveIntegerField(default=0, help_text="Shop order (featured). Lower number shows first.")
    is_test = models.BooleanField(default=False, help_text="Test catalogue item; replace before launch.")

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name = "Perfume"
        verbose_name_plural = "Perfumes"
        indexes = [models.Index(fields=["active", "gender"]), models.Index(fields=["scent_family"])]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or "perfume"
            slug, n = base, 2
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{n}"; n += 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def effective_collection_slugs(self):
        """Unisex appears in all three collections without DB duplication."""
        if self.gender == self.Gender.UNISEX:
            return ["mens", "womens", "unisex"]
        return [self.gender]

    def __str__(self):
        return self.name


class ProductVariant(TimeStamped):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    sku = models.CharField(max_length=64, unique=True)
    size_ml = models.PositiveIntegerField(default=50)
    price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Price in EGP for this size.")  # EGP
    compare_at_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Optional old price shown crossed out. Must be higher than the price.")
    stock = models.IntegerField(default=0, help_text="How many bottles you have. Orders reduce this automatically.")
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["product__name", "size_ml"]
        verbose_name = "Perfume size, price & stock"
        verbose_name_plural = "Perfume sizes, prices & stock"
        constraints = [
            models.CheckConstraint(condition=models.Q(stock__gte=0), name="variant_stock_non_negative"),
            models.CheckConstraint(condition=models.Q(price__gte=0), name="variant_price_non_negative"),
            models.UniqueConstraint(fields=["product", "size_ml"], name="unique_product_size"),
        ]

    def clean(self):
        if self.stock < 0:
            raise ValidationError("Stock cannot be negative.")
        if self.compare_at_price is not None and self.price is not None \
                and self.compare_at_price <= self.price:
            raise ValidationError("Compare-at (old) price must be higher than the price, or left empty.")

    def __str__(self):
        return f"{self.product.name} {self.size_ml}ml ({self.sku})"


class Bundle(TimeStamped):
    name = models.CharField(max_length=160)
    name_ar = models.CharField(max_length=160, blank=True, help_text="Arabic bundle name. Searchable in Arabic.")
    slug = models.SlugField(max_length=180, unique=True, blank=True)
    description = models.TextField(blank=True)
    description_ar = models.TextField(blank=True, help_text="Arabic description.")
    price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Bundle price in EGP (usually less than buying the perfumes separately).")  # EGP
    image_url = models.URLField(blank=True)
    active = models.BooleanField(default=True)
    is_test = models.BooleanField(default=False)

    class Meta:
        ordering = ["name"]
        verbose_name = "Bundle"
        verbose_name_plural = "Bundles"
        constraints = [
            models.CheckConstraint(condition=models.Q(price__gte=0), name="bundle_price_non_negative"),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or "bundle"
            slug, n = base, 2
            while Bundle.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{n}"; n += 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def components_total(self):
        total = Decimal("0")
        for item in self.items.select_related("variant"):
            total += item.variant.price * item.quantity
        return total

    @property
    def saving(self):
        return max(self.components_total - self.price, Decimal("0"))

    @property
    def available_quantity(self):
        """Derived from component stock; bundles have no separate stock."""
        quantities = []
        for item in self.items.select_related("variant"):
            if item.quantity <= 0:
                continue
            quantities.append(item.variant.stock // item.quantity)
        return min(quantities) if quantities else 0

    def __str__(self):
        return self.name


class BundleItem(models.Model):
    bundle = models.ForeignKey(Bundle, on_delete=models.CASCADE, related_name="items")
    variant = models.ForeignKey(ProductVariant, on_delete=models.PROTECT, related_name="bundle_items")
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        verbose_name = "Perfume in bundle"
        verbose_name_plural = "Perfumes in bundle"
        constraints = [
            models.UniqueConstraint(fields=["bundle", "variant"], name="unique_bundle_variant"),
            models.CheckConstraint(condition=models.Q(quantity__gte=1), name="bundle_item_quantity_at_least_1"),
        ]

    def __str__(self):
        return f"{self.quantity} x {self.variant} in {self.bundle}"


class Offer(TimeStamped):
    class OfferType(models.TextChoices):
        BUY_X_GET_Y = "buy_x_get_y", "Buy X Get Y free"
        PERCENT_AT_QTY = "percent_at_qty", "Percent off at quantity"
        FLAT_PERCENT = "flat_percent", "Flat percent sale"

    class Scope(models.TextChoices):
        ALL = "all", "All perfumes"
        ONLY_SELECTED = "only_selected", "Only selected perfumes"
        ALL_EXCEPT_SELECTED = "all_except_selected", "All except selected perfumes"

    name = models.CharField(max_length=160)
    name_ar = models.CharField(max_length=160, blank=True, help_text="Arabic offer name shown to Arabic shoppers (e.g. اشترِ 2 واحصل على 1 مجانًا).")
    offer_type = models.CharField(max_length=30, choices=OfferType.choices)
    buy_quantity = models.PositiveIntegerField(default=2, help_text="For Buy X Get Y / percent-at-quantity threshold.")
    get_quantity = models.PositiveIntegerField(default=1, help_text="For Buy X Get Y.")
    percent = models.DecimalField(max_digits=5, decimal_places=2, default=0, help_text="0-100 for percent offers.")
    scope = models.CharField(max_length=30, choices=Scope.choices, default=Scope.ALL)
    products = models.ManyToManyField(Product, blank=True, related_name="offers",
                                      help_text="Selected perfumes for only/except scope.")
    active = models.BooleanField(default=False, help_text="Ticked = offer is live in the shop right now (inside its dates). Test with it unticked first.")
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    priority = models.PositiveIntegerField(default=100, help_text="Lower runs first.")

    class Meta:
        ordering = ["priority", "id"]
        verbose_name = "Offer"
        verbose_name_plural = "Offers (automatic discounts, no coupon codes)"

    def clean(self):
        if self.percent < 0 or self.percent > 100:
            raise ValidationError("Percent must be between 0 and 100.")
        if self.offer_type == self.OfferType.BUY_X_GET_Y and (self.buy_quantity < 1 or self.get_quantity < 1):
            raise ValidationError("Buy/Get quantities must be at least 1.")
        if self.offer_type in (self.OfferType.PERCENT_AT_QTY, self.OfferType.FLAT_PERCENT) \
                and self.percent <= 0:
            raise ValidationError("Enter a percent above 0 for a percent offer (e.g. 30 for 30% off).")
        if self.offer_type == self.OfferType.PERCENT_AT_QTY and self.buy_quantity < 1:
            raise ValidationError("Buy quantity must be at least 1.")
        if self.starts_at and self.ends_at and self.ends_at <= self.starts_at:
            raise ValidationError("End date must be after the start date.")

    def applies_to_product(self, product_id):
        if self.scope == self.Scope.ALL:
            return True
        selected = set(self.products.values_list("id", flat=True)) if self.pk else set()
        if self.scope == self.Scope.ONLY_SELECTED:
            return product_id in selected
        return product_id not in selected

    def __str__(self):
        return self.name


class CustomerProfile(TimeStamped):
    class Role(models.TextChoices):
        CUSTOMER = "customer", "Customer"
        OWNER = "owner", "Owner"
        MANAGER = "manager", "Manager"
        ORDER_STAFF = "order_staff", "Order Staff"
        INVENTORY_STAFF = "inventory_staff", "Inventory Staff"
        CONTENT_STAFF = "content_staff", "Content Staff"

    class Meta:
        verbose_name = "Customer / employee profile"
        verbose_name_plural = "Customers & employee profiles"

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    phone = models.CharField(max_length=20, blank=True)
    role = models.CharField(max_length=30, choices=Role.choices, default=Role.CUSTOMER)

    def clean(self):
        # Owner cannot lock everyone out: last active owner cannot be demoted/deactivated.
        if self.pk:
            old = CustomerProfile.objects.filter(pk=self.pk).first()
            if old and old.role == self.Role.OWNER and self.role != self.Role.OWNER:
                others = CustomerProfile.objects.filter(role=self.Role.OWNER, user__is_active=True).exclude(pk=self.pk)
                if not others.exists():
                    raise ValidationError("Cannot demote the last owner.")
        if self.role == self.Role.OWNER and not self.user.is_active:
            others = CustomerProfile.objects.filter(role=self.Role.OWNER, user__is_active=True).exclude(pk=self.pk)
            if not others.exists():
                raise ValidationError("Cannot deactivate the last owner.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user} ({self.role})"


class Address(TimeStamped):
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=60, blank=True)
    governorate = models.CharField(max_length=80)
    city = models.CharField(max_length=120)
    address_line = models.CharField(max_length=255)
    phone = models.CharField(max_length=20, blank=True)
    is_default = models.BooleanField(default=False)

    class Meta:
        verbose_name = "Saved address"
        verbose_name_plural = "Saved addresses"

    def __str__(self):
        return f"{self.city}, {self.governorate}"


def generate_order_code():
    return "MONTU-" + "".join(secrets.choice("ABCDEFGHJKMNPQRSTUVWXYZ23456789") for _ in range(6))


class Order(TimeStamped):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        PROCESSING = "processing", "Processing"
        SHIPPED = "shipped", "Shipped"
        DELIVERED = "delivered", "Delivered"
        CANCELLED = "cancelled", "Cancelled"
        RETURN_REQUESTED = "return_requested", "Return requested"
        RETURNED = "returned", "Returned"

    class PaymentMethod(models.TextChoices):
        COD = "cod", "Cash on Delivery"
        CARD = "card", "Card (Paymob)"

    class PaymentStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        PENDING_COLLECTION = "pending_collection", "Pending collection"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"

    code = models.CharField(max_length=20, unique=True, default=generate_order_code, editable=False)
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                 on_delete=models.SET_NULL, related_name="orders")
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.PENDING)
    payment_method = models.CharField(max_length=10, choices=PaymentMethod.choices, default=PaymentMethod.COD)
    payment_status = models.CharField(max_length=30, choices=PaymentStatus.choices,
                                      default=PaymentStatus.PENDING_COLLECTION)
    # Checkout snapshot (guest or account)
    customer_name = models.CharField(max_length=160)
    phone = models.CharField(max_length=20)  # normalised Egyptian mobile, e.g. 01xxxxxxxxx
    email = models.EmailField(blank=True)
    governorate = models.CharField(max_length=80)
    city = models.CharField(max_length=120)
    address_line = models.CharField(max_length=255)
    delivery_instructions = models.TextField(blank=True)
    subtotal_before_offers = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    offer_discount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    offer_snapshot = models.JSONField(default=list, blank=True)
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    idempotency_key = models.CharField(max_length=120, unique=True, null=True, blank=True)
    internal_notes = models.TextField(blank=True)
    stock_restored = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Order"
        verbose_name_plural = "Orders"

    @property
    def subtotal_after_offers(self):
        return self.subtotal_before_offers - self.offer_discount

    def __str__(self):
        return f"{self.code} ({self.status})"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    variant = models.ForeignKey(ProductVariant, null=True, blank=True, on_delete=models.SET_NULL)
    bundle = models.ForeignKey(Bundle, null=True, blank=True, on_delete=models.SET_NULL)
    # Snapshots survive later product edits/deletion.
    product_name = models.CharField(max_length=200)
    product_name_ar = models.CharField(max_length=200, blank=True)  # Arabic snapshot for tracking/account
    sku = models.CharField(max_length=64, blank=True)
    size_ml = models.PositiveIntegerField(null=True, blank=True)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    line_total = models.DecimalField(max_digits=12, decimal_places=2)
    bundle_contents_snapshot = models.JSONField(default=list, blank=True)

    class Meta:
        verbose_name = "Order item"
        verbose_name_plural = "Order items"

    def __str__(self):
        return f"{self.quantity} x {self.product_name}"


class InventoryMovement(TimeStamped):
    class Reason(models.TextChoices):
        ORDER = "order", "Order"
        CANCELLATION = "cancellation", "Cancellation restore"
        RETURN = "return", "Return"
        ADJUSTMENT = "adjustment", "Manual adjustment"
        SEED = "seed", "Seed"

    variant = models.ForeignKey(ProductVariant, on_delete=models.CASCADE, related_name="movements")
    change = models.IntegerField(help_text="Negative = deducted, positive = restored/added.")
    reason = models.CharField(max_length=30, choices=Reason.choices, default=Reason.ADJUSTMENT)
    order = models.ForeignKey(Order, null=True, blank=True, on_delete=models.SET_NULL, related_name="movements")
    note = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Stock history entry"
        verbose_name_plural = "Stock history (advanced)"

    def __str__(self):
        return f"{self.variant.sku}: {self.change:+d} ({self.reason})"


class Review(TimeStamped):
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="reviews")
    order_item = models.ForeignKey(OrderItem, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField()  # 1-5
    title = models.CharField(max_length=160, blank=True)
    body = models.TextField(blank=True)
    approved = models.BooleanField(default=False, help_text="Moderation: only approved reviews show publicly.")

    class Meta:
        verbose_name = "Review"
        verbose_name_plural = "Reviews (approve before they show)"
        constraints = [
            models.UniqueConstraint(fields=["customer", "order_item"], name="unique_review_per_item"),
            models.CheckConstraint(condition=models.Q(rating__gte=1, rating__lte=5), name="review_rating_1_to_5"),
        ]
        ordering = ["-created_at"]

    def clean(self):
        if not 1 <= self.rating <= 5:
            raise ValidationError("Rating must be 1-5.")
        if self.order_item_id and self.order_item.order.status != Order.Status.DELIVERED:
            raise ValidationError("Reviews are only for delivered orders.")

    def __str__(self):
        return f"{self.rating}* {self.product.name}"


class WishlistItem(TimeStamped):
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wishlist")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="wishlisted_by")

    class Meta:
        verbose_name = "Wishlist item"
        verbose_name_plural = "Wishlist items (advanced)"
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["customer", "product"], name="unique_wishlist_item")]


class StoreSettings(TimeStamped):
    """Singleton (pk=1), edited in Admin. Delivery figures are configurable,
    not final until Youssef confirms them."""
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("70"), help_text="Delivery fee in EGP. NOTE: 70 EGP is not final yet — confirm the courier price before launch.")
    free_delivery_threshold = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("2000"), help_text="Free delivery when the order total AFTER offers reaches this amount (EGP).")
    delivery_estimate = models.CharField(max_length=80, default="2-5 business days")
    delivery_estimate_ar = models.CharField(max_length=80, blank=True, default="2–5 أيام عمل", help_text="Arabic delivery estimate, e.g. 2–5 أيام عمل.")
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=30, blank=True)
    whatsapp = models.CharField(max_length=30, blank=True)
    instagram = models.CharField(max_length=120, blank=True)
    announcement = models.CharField(max_length=255, blank=True, help_text="Optional one-line message at the very top of the shop. Leave empty for none.")
    announcement_ar = models.CharField(max_length=255, blank=True, help_text="Arabic version of the announcement bar. Fill both languages, or Arabic shoppers see the English text.")
    card_payment_enabled = models.BooleanField(default=False, help_text="Paymob not connected yet; keep off.")

    class Meta:
        verbose_name = "Store settings"
        verbose_name_plural = "Store settings (delivery, contact, announcement)"

    def clean(self):
        if self.delivery_fee < 0:
            raise ValidationError("Delivery fee cannot be negative.")
        if self.free_delivery_threshold < 0:
            raise ValidationError("Free-delivery threshold cannot be negative.")
        if self.card_payment_enabled:
            raise ValidationError(
                "Card payment (Paymob) is not connected yet, so this must stay off. "
                "Turning it on here would not make card payment work.")

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return "Store settings"


class SearchLog(TimeStamped):
    """A shop search that found nothing. Youssef reads these in Admin to
    see what customers wanted (Shopify-style zero-result report)."""
    term = models.CharField(max_length=120)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Search with no results"
        verbose_name_plural = "Searches with no results (advanced)"

    def __str__(self):
        return self.term


class AuditLog(TimeStamped):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                              on_delete=models.SET_NULL, related_name="audit_logs")
    action = models.CharField(max_length=120)
    object_repr = models.CharField(max_length=255, blank=True)
    details = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Audit log entry"
        verbose_name_plural = "Audit log (advanced, owner only)"

    def __str__(self):
        return f"{self.action} {self.object_repr}"
