"""مونتو business logic: phone validation, offers engine, cart pricing,
atomic order creation/cancellation, privacy-safe tracking.

Locked rules:
- No coupon codes. Offers apply automatically; bundles excluded from offers.
- Cheapest eligible perfume is free; never double-discount one perfume.
- Free delivery is calculated AFTER offers.
- Card payment (Paymob) is coming soon: server rejects it, never fakes success.
- Tracking requires order code + phone, never phone alone.
"""
import re
from collections import defaultdict
from decimal import Decimal, ROUND_HALF_UP

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.utils import timezone

from .models import (AuditLog, Bundle, InventoryMovement, Offer, Order,
                     OrderItem, ProductVariant, StoreSettings)

CENT = Decimal("0.01")

# The 27 Egyptian governorates offered at checkout (frontend GOVERNORATES).
GOVERNORATES = {
    "Cairo", "Giza", "Alexandria", "Dakahlia", "Red Sea", "Beheira", "Fayoum",
    "Gharbia", "Ismailia", "Menofia", "Minya", "Qalyubia", "New Valley",
    "Suez", "Aswan", "Assiut", "Beni Suef", "Port Said", "Damietta",
    "Sharkia", "South Sinai", "Kafr El Sheikh", "Matrouh", "Luxor", "Qena",
    "North Sinai", "Sohag",
}


def money(value):
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


class ShopError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


# ---------------------------------------------------------------- phones
def normalize_egyptian_phone(raw):
    """Accept 01xxxxxxxxx, +20..., 0020...; return normalised 01xxxxxxxxx or None."""
    if not raw:
        return None
    digits = re.sub(r"[\s\-()]", "", str(raw).strip())
    if digits.startswith("+20"):
        digits = "0" + digits[3:]
    elif digits.startswith("0020"):
        digits = "0" + digits[4:]
    elif digits.startswith("20") and len(digits) == 12:
        digits = "0" + digits[2:]
    if re.fullmatch(r"01[0125]\d{8}", digits):
        return digits
    return None


def require_phone(raw):
    phone = normalize_egyptian_phone(raw)
    if not phone:
        raise ShopError("Enter a valid Egyptian mobile number, e.g. 01012345678.")
    return phone


# ---------------------------------------------------------------- offers
def active_offers(now=None):
    now = now or timezone.now()
    offers = Offer.objects.filter(active=True).prefetch_related("products").order_by("priority", "id")
    result = []
    for offer in offers:
        if offer.starts_at and offer.starts_at > now:
            continue
        if offer.ends_at and offer.ends_at < now:
            continue
        offer._selected_ids = set(offer.products.values_list("id", flat=True))
        result.append(offer)
    return result


def _eligible(offer, unit):
    selected = getattr(offer, "_selected_ids", None)
    if selected is None:
        selected = set(offer.products.values_list("id", flat=True)) if offer.pk else set()
    if offer.scope == Offer.Scope.ALL:
        return True
    if offer.scope == Offer.Scope.ONLY_SELECTED:
        return unit["product_id"] in selected
    return unit["product_id"] not in selected


def apply_offers(units, offers):
    """units: list of dicts {product_id, variant_id, price(Decimal)} — perfumes only,
    bundles never reach here. Returns (total_discount, breakdown, hints).
    Each unit is discounted at most once; offers run in priority order."""
    discounted = [False] * len(units)
    total = Decimal("0")
    breakdown = []
    hints = []

    for offer in offers:
        eligible_idx = [i for i, u in enumerate(units) if not discounted[i] and _eligible(offer, u)]
        if not eligible_idx:
            continue
        discount = Decimal("0")
        used = []

        if offer.offer_type == Offer.OfferType.BUY_X_GET_Y:
            group = offer.buy_quantity + offer.get_quantity
            groups = len(eligible_idx) // group
            if groups == 0:
                needed = group - len(eligible_idx)
                hints.append({"offer": offer.name, "offer_ar": offer.name_ar, "add_more": needed,
                              "message": f"Add {needed} more eligible perfume(s) for {offer.name}."})
                continue
            free_count = groups * offer.get_quantity
            cheapest = sorted(eligible_idx, key=lambda i: units[i]["price"])[:free_count]
            for i in cheapest:
                discount += units[i]["price"]
                used.append(i)
            # Paid units in completed groups are consumed by this offer too,
            # so a later offer cannot re-discount the same basket units.
            paid_needed = groups * offer.buy_quantity
            remaining = [i for i in eligible_idx if i not in used]
            used.extend(sorted(remaining, key=lambda i: -units[i]["price"])[:paid_needed])

        elif offer.offer_type == Offer.OfferType.PERCENT_AT_QTY:
            if len(eligible_idx) < offer.buy_quantity:
                needed = offer.buy_quantity - len(eligible_idx)
                hints.append({"offer": offer.name, "offer_ar": offer.name_ar, "add_more": needed,
                              "message": f"Add {needed} more eligible perfume(s) for {offer.name}."})
                continue
            for i in eligible_idx:
                discount += units[i]["price"] * offer.percent / Decimal("100")
                used.append(i)

        elif offer.offer_type == Offer.OfferType.FLAT_PERCENT:
            for i in eligible_idx:
                discount += units[i]["price"] * offer.percent / Decimal("100")
                used.append(i)

        if discount > 0:
            for i in used:
                discounted[i] = True
            discount = money(discount)
            total += discount
            breakdown.append({"offer_id": offer.id, "offer": offer.name, "offer_ar": offer.name_ar, "discount": str(discount)})

    return money(total), breakdown, hints


# ---------------------------------------------------------------- cart
def resolve_cart(items):
    """Validate cart items and return (lines, units, required_stock).
    items: [{type: 'variant'|'bundle', id, quantity}]"""
    if not isinstance(items, list) or not items:
        raise ShopError("Your cart is empty.")
    if len(items) > 50:
        raise ShopError("Too many different items in one cart.")
    lines = []
    units = []
    required = defaultdict(int)  # variant_id -> total qty incl. bundle components

    for item in items:
        if not isinstance(item, dict):
            raise ShopError("A cart item is not valid. Please refresh your cart.")
        raw_qty = item.get("quantity")
        if isinstance(raw_qty, bool) or not isinstance(raw_qty, int):
            raise ShopError("Quantity must be a whole number between 1 and 99.")
        qty = raw_qty
        if qty < 1 or qty > 99:
            raise ShopError("Quantity must be between 1 and 99.")
        raw_id = item.get("id")
        if isinstance(raw_id, bool) or not isinstance(raw_id, int) or raw_id < 1:
            raise ShopError("A perfume in your cart is no longer available.")
        kind = item.get("type")
        if kind == "variant":
            variant = (ProductVariant.objects.select_related("product")
                       .filter(pk=item.get("id"), active=True, product__active=True).first())
            if not variant:
                raise ShopError("A perfume in your cart is no longer available.")
            required[variant.id] += qty
            for _ in range(qty):
                units.append({"product_id": variant.product_id, "variant_id": variant.id,
                              "price": variant.price})
            lines.append({"type": "variant", "variant": variant, "bundle": None, "quantity": qty,
                          "unit_price": variant.price, "line_total": money(variant.price * qty)})
        elif kind == "bundle":
            bundle = (Bundle.objects.prefetch_related("items__variant__product")
                      .filter(pk=item.get("id"), active=True).first())
            if not bundle or not bundle.items.exists():
                raise ShopError("A bundle in your cart is no longer available.")
            for component in bundle.items.all():
                required[component.variant_id] += component.quantity * qty
            lines.append({"type": "bundle", "variant": None, "bundle": bundle, "quantity": qty,
                          "unit_price": bundle.price, "line_total": money(bundle.price * qty)})
        else:
            raise ShopError("Unknown cart item type.")
    return lines, units, required


def check_stock(required, variants_by_id=None):
    variants = variants_by_id or {v.id: v for v in ProductVariant.objects.filter(pk__in=required.keys())}
    for variant_id, qty in required.items():
        variant = variants.get(variant_id)
        if variant is None or qty > variant.stock:
            name = variant.product.name if variant else "A perfume"
            raise ShopError(f"Only {variant.stock if variant else 0} left of {name}.", status=409)
    return variants


def quote_cart(items, offers=None, settings_obj=None):
    lines, units, required = resolve_cart(items)
    check_stock(required)
    settings_obj = settings_obj or StoreSettings.load()
    offers = active_offers() if offers is None else offers
    subtotal_before = money(sum((line["line_total"] for line in lines), Decimal("0")))
    discount, breakdown, hints = apply_offers(units, offers)
    subtotal_after = money(subtotal_before - discount)
    # Free delivery calculated AFTER offers.
    if subtotal_after >= settings_obj.free_delivery_threshold:
        delivery = Decimal("0.00")
    else:
        delivery = money(settings_obj.delivery_fee)
    return {
        "lines": lines,
        "subtotal_before_offers": subtotal_before,
        "offer_discount": discount,
        "offer_breakdown": breakdown,
        "hints": hints,
        "subtotal_after_offers": subtotal_after,
        "delivery_fee": delivery,
        "free_delivery_threshold": settings_obj.free_delivery_threshold,
        "amount_to_free_delivery": money(max(settings_obj.free_delivery_threshold - subtotal_after, Decimal("0"))),
        "total": money(subtotal_after + delivery),
    }


def quote_to_dict(quote):
    return {
        "items": [{
            "type": line["type"],
            "id": (line["variant"].id if line["variant"] else line["bundle"].id),
            "name": (line["variant"].product.name if line["variant"] else line["bundle"].name),
            "quantity": line["quantity"],
            "unit_price": str(line["unit_price"]),
            "line_total": str(line["line_total"]),
        } for line in quote["lines"]],
        "subtotal_before_offers": str(quote["subtotal_before_offers"]),
        "offer_discount": str(quote["offer_discount"]),
        "offer_breakdown": quote["offer_breakdown"],
        "hints": quote["hints"],
        "subtotal_after_offers": str(quote["subtotal_after_offers"]),
        "delivery_fee": str(quote["delivery_fee"]),
        "free_delivery_threshold": str(quote["free_delivery_threshold"]),
        "amount_to_free_delivery": str(quote["amount_to_free_delivery"]),
        "total": str(quote["total"]),
        "currency": "EGP",
    }


# ---------------------------------------------------------------- orders

def _create_order_row(data, customer, phone, email, quote, idempotency_key):
    """Insert the Order row, retrying on order-code collision. A lost
    idempotency race returns the winning order instead of a 500."""
    for attempt in range(5):
        try:
            with transaction.atomic():
                return Order.objects.create(
                    customer=customer if (customer and customer.is_authenticated) else None,
                    status=Order.Status.PENDING,
                    payment_method=Order.PaymentMethod.COD,
                    payment_status=Order.PaymentStatus.PENDING_COLLECTION,
                    customer_name=str(data["customer_name"]).strip(),
                    phone=phone,
                    email=email,
                    governorate=str(data["governorate"]).strip(),
                    city=str(data["city"]).strip(),
                    address_line=str(data["address_line"]).strip(),
                    delivery_instructions=str(data.get("delivery_instructions") or "").strip(),
                    subtotal_before_offers=quote["subtotal_before_offers"],
                    offer_discount=quote["offer_discount"],
                    offer_snapshot=quote["offer_breakdown"],
                    delivery_fee=quote["delivery_fee"],
                    total=quote["total"],
                    idempotency_key=idempotency_key,
                ), True
        except IntegrityError:
            if idempotency_key:
                existing = Order.objects.filter(
                    idempotency_key=idempotency_key).first()
                if existing:
                    return existing, False
            if attempt == 4:
                raise ShopError("Could not place your order. Please try again.",
                                status=409)
    raise ShopError("Could not place your order. Please try again.", status=409)


@transaction.atomic
def create_order(data, customer=None):
    if not isinstance(data, dict):
        raise ShopError("Checkout details are not valid.")
    idempotency_key = str(data.get("idempotency_key") or "").strip()[:120] or None
    if idempotency_key:
        existing = Order.objects.filter(idempotency_key=idempotency_key).first()
        if existing:
            # A retry of the same checkout returns the same order. A
            # different phone with the same key gets nothing back.
            if normalize_egyptian_phone(data.get("phone")) != existing.phone:
                raise ShopError("This checkout was already submitted. "
                                "Please check My Orders & Tracking.", status=409)
            return existing, False

    payment_method = data.get("payment_method") or Order.PaymentMethod.COD
    if payment_method == Order.PaymentMethod.CARD:
        # Paymob is not connected. Never fake a successful card payment.
        raise ShopError("Card payment is coming soon. Please choose Cash on Delivery.", status=400)
    if payment_method != Order.PaymentMethod.COD:
        raise ShopError("Unknown payment method.")

    phone = require_phone(data.get("phone"))
    limits = {"customer_name": 160, "governorate": 80, "city": 120,
              "address_line": 255, "delivery_instructions": 2000, "email": 254}
    for field, limit in limits.items():
        if len(str(data.get(field) or "")) > limit:
            raise ShopError(f"Your {field.replace('_', ' ')} is too long.")
    for field, label in [("customer_name", "name"), ("governorate", "governorate"),
                         ("city", "city/area"), ("address_line", "address")]:
        if not str(data.get(field) or "").strip():
            raise ShopError(f"Please enter your {label}.")
    if str(data["governorate"]).strip() not in GOVERNORATES:
        raise ShopError("Please choose your governorate from the list.")
    email = str(data.get("email") or "").strip()
    if email:
        try:
            validate_email(email)
        except DjangoValidationError:
            raise ShopError("Enter a valid email, or leave it empty.")

    items = data.get("items") or []
    lines, units, required = resolve_cart(items)

    # Lock variant rows in a stable order, then re-validate stock under lock.
    locked = {v.id: v for v in ProductVariant.objects.select_for_update()
              .select_related("product").filter(pk__in=required.keys()).order_by("id")}
    check_stock(required, locked)

    settings_obj = StoreSettings.load()
    quote = quote_cart(items, settings_obj=settings_obj)

    order, row_created = _create_order_row(data, customer, phone, email, quote, idempotency_key)
    if not row_created:
        return order, False

    for line in lines:
        if line["variant"]:
            variant = line["variant"]
            OrderItem.objects.create(
                order=order, variant=variant, product_name=variant.product.name,
                product_name_ar=variant.product.name_ar,
                sku=variant.sku, size_ml=variant.size_ml, unit_price=line["unit_price"],
                quantity=line["quantity"], line_total=line["line_total"])
        else:
            bundle = line["bundle"]
            contents = [{"name": c.variant.product.name,
                         "name_ar": c.variant.product.name_ar, "sku": c.variant.sku,
                         "size_ml": c.variant.size_ml, "quantity": c.quantity}
                        for c in bundle.items.select_related("variant__product")]
            OrderItem.objects.create(
                order=order, bundle=bundle, product_name=bundle.name,
                product_name_ar=bundle.name_ar,
                unit_price=line["unit_price"], quantity=line["quantity"],
                line_total=line["line_total"], bundle_contents_snapshot=contents)

    # Atomic stock deduction (aggregate incl. bundle components).
    for variant_id, qty in required.items():
        variant = locked[variant_id]
        variant.stock -= qty
        if variant.stock < 0:  # belt and braces; check_stock already guards
            raise ShopError("Not enough stock.", status=409)
        variant.save(update_fields=["stock", "updated_at"])
        InventoryMovement.objects.create(
            variant=variant, change=-qty, reason=InventoryMovement.Reason.ORDER, order=order)

    AuditLog.objects.create(actor=order.customer, action="order.created",
                            object_repr=order.code, details={"total": str(order.total)})
    return order, True


@transaction.atomic
def cancel_order(order, actor=None):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.status == Order.Status.DELIVERED:
        raise ShopError("A delivered order cannot be cancelled.", status=409)
    if order.status in (Order.Status.CANCELLED, Order.Status.RETURNED):
        raise ShopError("This order is already cancelled.", status=409)
    if order.status == Order.Status.SHIPPED:
        raise ShopError("A shipped order cannot be cancelled; request a return instead.", status=409)
    if order.status == Order.Status.RETURN_REQUESTED:
        raise ShopError("This order has a return requested; mark it Returned when "
                        "the perfume is back, so stock is restored then.", status=409)

    if not order.stock_restored:
        for movement in order.movements.filter(reason=InventoryMovement.Reason.ORDER):
            variant = ProductVariant.objects.select_for_update().get(pk=movement.variant_id)
            variant.stock += abs(movement.change)
            variant.save(update_fields=["stock", "updated_at"])
            InventoryMovement.objects.create(
                variant=variant, change=abs(movement.change),
                reason=InventoryMovement.Reason.CANCELLATION, order=order)
        order.stock_restored = True
    order.status = Order.Status.CANCELLED
    order.save(update_fields=["status", "stock_restored", "updated_at"])
    AuditLog.objects.create(actor=actor, action="order.cancelled", object_repr=order.code)
    return order


# ---------------------------------------------------------------- tracking
def track_order(code, phone_raw):
    """Requires BOTH order code and checkout phone. Privacy-safe response."""
    phone = normalize_egyptian_phone(phone_raw)
    if not code or not phone:
        raise ShopError("Enter your order code and the phone number used at checkout.", status=404)
    order = Order.objects.filter(code=str(code).strip().upper(), phone=phone).first()
    if not order:
        raise ShopError("We could not find an order with that code and phone number.", status=404)
    return {
        "code": order.code,
        "status": order.status,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "city": order.city,
        "governorate": order.governorate,
        "total": str(order.total),
        "currency": "EGP",
        "created_at": order.created_at.isoformat(),
        "items": [{"name": i.product_name, "name_ar": i.product_name_ar, "quantity": i.quantity,
                   "line_total": str(i.line_total)} for i in order.items.all()],
        # Deliberately no name, phone, email, street address, instructions, notes.
    }


def recover_order_code(name, email, phone_raw):
    """Lost-code recovery: name + email + phone must all match.
    Reveals only code, status, city/governorate."""
    phone = normalize_egyptian_phone(phone_raw)
    if not (name and email and phone):
        raise ShopError("Enter the name, email and phone used at checkout.", status=404)
    orders = Order.objects.filter(
        customer_name__iexact=str(name).strip(),
        email__iexact=str(email).strip(), phone=phone).order_by("-created_at")[:5]
    if not orders:
        raise ShopError("We could not find an order with those details.", status=404)
    return [{"code": o.code, "status": o.status, "city": o.city,
             "governorate": o.governorate} for o in orders]


# ---------------------------------------------------------------- transitions
# Allowed order-status moves in Admin. Cancelling always goes through
# cancel_order() so stock is restored exactly once; editing the status
# field directly can no longer skip the stock restore.
ALLOWED_TRANSITIONS = {
    Order.Status.PENDING: {Order.Status.CONFIRMED, Order.Status.PROCESSING,
                           Order.Status.CANCELLED},
    Order.Status.CONFIRMED: {Order.Status.PROCESSING, Order.Status.SHIPPED,
                             Order.Status.CANCELLED},
    Order.Status.PROCESSING: {Order.Status.SHIPPED, Order.Status.CANCELLED},
    Order.Status.SHIPPED: {Order.Status.DELIVERED, Order.Status.RETURN_REQUESTED},
    Order.Status.DELIVERED: {Order.Status.RETURN_REQUESTED},
    Order.Status.RETURN_REQUESTED: {Order.Status.RETURNED},
    Order.Status.CANCELLED: set(),
    Order.Status.RETURNED: set(),
}


@transaction.atomic
def set_order_status(order, new_status, actor=None):
    """Move an order to a new status with stock/payment side effects."""
    order = Order.objects.select_for_update().get(pk=order.pk)
    if new_status == order.status:
        return order
    if new_status == Order.Status.CANCELLED:
        return cancel_order(order, actor=actor)
    allowed = ALLOWED_TRANSITIONS.get(order.status, set())
    if new_status not in allowed:
        raise ShopError(
            f"An order that is {order.get_status_display()} cannot become "
            f"{Order.Status(new_status).label}.", status=409)
    order.status = new_status
    fields = ["status", "updated_at"]
    if new_status == Order.Status.DELIVERED \
            and order.payment_method == Order.PaymentMethod.COD:
        order.payment_status = Order.PaymentStatus.PAID
        fields.append("payment_status")
    if new_status == Order.Status.RETURNED and not order.stock_restored:
        for movement in order.movements.filter(reason=InventoryMovement.Reason.ORDER):
            variant = ProductVariant.objects.select_for_update().get(
                pk=movement.variant_id)
            variant.stock += abs(movement.change)
            variant.save(update_fields=["stock", "updated_at"])
            InventoryMovement.objects.create(
                variant=variant, change=abs(movement.change),
                reason=InventoryMovement.Reason.RETURN, order=order)
        order.stock_restored = True
        fields.append("stock_restored")
    order.save(update_fields=fields)
    AuditLog.objects.create(actor=actor, action=f"order.{new_status}",
                            object_repr=order.code)
    return order
