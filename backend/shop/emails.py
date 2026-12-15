"""Order confirmation email (stub until SMTP is configured).

Wired from ShopConfig.ready() via a post_save signal on Order so guest and
signed-in checkout both get it without changing the checkout service.
Sending is deferred with transaction.on_commit: no email for an order that
rolls back, and order items exist by the time it runs. Idempotent checkout
retries do not re-send (signal only fires on created=True).

With the default console EMAIL_BACKEND the message is printed to the
server log, NOT delivered. Set the EMAIL_* env vars in config/settings.py
to send real mail. Failures are swallowed: email must never break checkout.
"""
from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models.signals import post_save


def send_order_confirmation(order_id):
    from .models import Order

    order = Order.objects.filter(pk=order_id).prefetch_related("items").first()
    if order is None or not (order.email or "").strip():
        return False
    lines = [
        f"Hi {order.customer_name},",
        "",
        "Thank you for your order from JACKAL Fragrances.",
        f"Order code: {order.code}",
        f"Total: {order.total} EGP (Cash on Delivery - pay when it arrives)",
        f"Delivery: {order.delivery_fee} EGP to {order.city}, {order.governorate}",
        "",
        "Items:",
    ]
    for item in order.items.all():
        lines.append(f"- {item.quantity} x {item.product_name} - {item.line_total} EGP")
    lines += [
        "",
        "Track your order on the website with your order code and the "
        "phone number used at checkout.",
        "",
        "JACKAL Fragrances",
    ]
    try:
        send_mail(
            subject=f"Your JACKAL order {order.code} is confirmed",
            message="\n".join(lines),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.email.strip()],
            fail_silently=False,
        )
    except Exception:
        return False
    return True


def _order_created(sender, instance, created, **kwargs):
    if created and (instance.email or "").strip():
        order_id = instance.pk
        transaction.on_commit(lambda: send_order_confirmation(order_id))


def register():
    from .models import Order

    post_save.connect(_order_created, sender=Order,
                      dispatch_uid="shop.order_confirmation_email")
