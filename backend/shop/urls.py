from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("collections", views.CollectionViewSet, basename="collection")
router.register("products", views.ProductViewSet, basename="product")
router.register("bundles", views.BundleViewSet, basename="bundle")
router.register("offers", views.OfferViewSet, basename="offer")
router.register("my-orders", views.CustomerOrderViewSet, basename="my-order")
router.register("wishlist", views.WishlistViewSet, basename="wishlist")
router.register("reviews", views.ReviewViewSet, basename="review")

urlpatterns = [
    path("", include(router.urls)),
    path("settings/", views.store_settings, name="store-settings"),
    path("cart/quote/", views.cart_quote, name="cart-quote"),
    path("checkout/", views.checkout, name="checkout"),
    path("orders/track/", views.track, name="order-track"),
    path("orders/recover-code/", views.recover_code, name="order-recover-code"),
]
