from django.apps import AppConfig


class ShopConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "shop"

    def ready(self):
        # Order confirmation email on order creation (see shop/emails.py).
        from . import emails

        emails.register()
