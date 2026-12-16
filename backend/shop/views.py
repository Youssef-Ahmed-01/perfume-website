import difflib

from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from . import services
from .models import (Bundle, Collection, Offer, Order, OrderItem, Product,
                     Review, SearchLog, StoreSettings, WishlistItem)
from .serializers import (BundleSerializer, CollectionSerializer,
                          CustomerOrderSerializer, OfferSerializer,
                          ProductSerializer, ReviewSerializer,
                          StoreSettingsSerializer, WishlistSerializer)


def shop_error_response(exc):
    return Response({"detail": exc.message}, status=exc.status)


class ReadPublicWriteAdmin(viewsets.ModelViewSet):
    """Public read; writes need the matching Django model permission, so
    employee groups (Manager/Content/...) are enforced on the API too,
    not just in Admin. A staff login alone is not enough to write."""

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [ModelWritePermission()]


class ModelWritePermission:
    """add/change/delete permission for the viewset's model."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_staff:
            return False
        if user.is_superuser:
            return True
        model = view.get_queryset().model
        action = {"create": "add", "update": "change",
                  "partial_update": "change", "destroy": "delete"}.get(view.action)
        if action is None:
            return False
        return user.has_perm(
            f"{model._meta.app_label}.{action}_{model._meta.model_name}")

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


class CollectionViewSet(ReadPublicWriteAdmin):
    queryset = Collection.objects.filter(active=True)
    serializer_class = CollectionSerializer
    lookup_field = "slug"


class ProductViewSet(ReadPublicWriteAdmin):
    serializer_class = ProductSerializer
    lookup_field = "slug"

    def get_queryset(self):
        qs = (Product.objects.filter(active=True)
              .prefetch_related("variants", "collections", "reviews"))
        params = self.request.query_params
        search = params.get("search", "").strip()
        if search:
            matched = qs.filter(Q(name__icontains=search)
                                | Q(name_ar__icontains=search)
                                | Q(inspired_by__icontains=search))
            if matched.exists():
                qs = matched
            else:
                # Typo tolerance: "sauvge" should still find Sauvage.
                # Compare the term with every word of every name/inspired-by
                # name; keep products whose best word is close enough.
                term = search.lower()
                keep = []
                for p in qs.only("id", "name", "name_ar", "inspired_by"):
                    words = f"{p.name} {p.name_ar} {p.inspired_by}".lower().split()
                    best = max((difflib.SequenceMatcher(None, term, w).ratio()
                                for w in words), default=0)
                    if best >= 0.72:
                        keep.append(p.id)
                qs = qs.filter(id__in=keep)
        collection = params.get("collection", "").strip().lower()
        if collection in ("mens", "womens"):
            # Unisex appears in Men's and Women's without duplication.
            qs = qs.filter(gender__in=[collection, Product.Gender.UNISEX])
        elif collection == "unisex":
            qs = qs.filter(gender=Product.Gender.UNISEX)
        family = params.get("scent_family", "").strip()
        if family:
            qs = qs.filter(scent_family=family)
        ordering = params.get("ordering", "")
        if ordering == "price_asc":
            qs = qs.order_by("variants__price", "name").distinct()
        elif ordering == "price_desc":
            qs = qs.order_by("-variants__price", "name").distinct()
        elif ordering == "newest":
            qs = qs.order_by("-created_at")
        return qs


    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        # Zero-result log for Admin (only the main shop grid sends log=1,
        # so predictive typing does not flood it).
        search = request.query_params.get("search", "").strip()
        if search and request.query_params.get("log") == "1":
            count = response.data.get("count", 0) if isinstance(
                response.data, dict) else len(response.data)
            if count == 0:
                SearchLog.objects.create(term=search[:120])
        return response


class BundleViewSet(ReadPublicWriteAdmin):
    serializer_class = BundleSerializer
    lookup_field = "slug"

    def get_queryset(self):
        qs = Bundle.objects.filter(active=True).prefetch_related("items__variant__product")
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(name_ar__icontains=search)
                | Q(items__variant__product__name__icontains=search)
                | Q(items__variant__product__name_ar__icontains=search)
                | Q(items__variant__product__inspired_by__icontains=search)).distinct()
        return qs


class OfferViewSet(ReadPublicWriteAdmin):
    serializer_class = OfferSerializer

    def get_queryset(self):
        if self.action in ("list", "retrieve") and not (
                self.request.user.is_superuser
                or self.request.user.has_perm("shop.view_offer")):
            return Offer.objects.filter(pk__in=[o.pk for o in services.active_offers()])
        return Offer.objects.all().prefetch_related("products")


@api_view(["GET"])
@permission_classes([AllowAny])
def store_settings(request):
    return Response(StoreSettingsSerializer(StoreSettings.load()).data)


@api_view(["POST"])
@permission_classes([AllowAny])
def cart_quote(request):
    try:
        quote = services.quote_cart(request.data.get("items") or [])
    except services.ShopError as exc:
        return shop_error_response(exc)
    return Response(services.quote_to_dict(quote))


@api_view(["POST"])
@permission_classes([AllowAny])
def checkout(request):
    """Guest or signed-in Cash on Delivery checkout. Card is rejected
    server-side until Paymob is connected."""
    try:
        order, created = services.create_order(request.data, customer=request.user)
    except services.ShopError as exc:
        return shop_error_response(exc)
    return Response({
        "code": order.code,
        "status": order.status,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "total": str(order.total),
        "delivery_fee": str(order.delivery_fee),
        "offer_discount": str(order.offer_discount),
        "currency": "EGP",
        "created": created,
    }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([AllowAny])
def track(request):
    try:
        return Response(services.track_order(request.data.get("code"), request.data.get("phone")))
    except services.ShopError as exc:
        return shop_error_response(exc)


@api_view(["POST"])
@permission_classes([AllowAny])
def recover_code(request):
    try:
        return Response({"orders": services.recover_order_code(
            request.data.get("name"), request.data.get("email"), request.data.get("phone"))})
    except services.ShopError as exc:
        return shop_error_response(exc)


class CustomerOrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CustomerOrderSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "code"

    def get_queryset(self):
        return Order.objects.filter(customer=self.request.user).prefetch_related("items")

    @action(detail=True, methods=["post"])
    def cancel(self, request, code=None):
        order = self.get_object()
        try:
            order = services.cancel_order(order, actor=request.user)
        except services.ShopError as exc:
            return shop_error_response(exc)
        return Response({"code": order.code, "status": order.status})


class WishlistViewSet(viewsets.ModelViewSet):
    serializer_class = WishlistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return WishlistItem.objects.filter(customer=self.request.user).select_related("product")

    def create(self, request, *args, **kwargs):
        # Adding the same perfume twice is a no-op, not a 500.
        product_id = request.data.get("product")
        if isinstance(product_id, int):
            existing = WishlistItem.objects.filter(
                customer=request.user, product_id=product_id).first()
            if existing:
                return Response(WishlistSerializer(existing).data,
                                status=status.HTTP_200_OK)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(customer=self.request.user)


class ReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = Review.objects.select_related("product", "customer")
        user = self.request.user
        can_moderate = user.is_authenticated and (
            user.is_superuser or user.has_perm("shop.change_review"))
        if self.action in ("update", "partial_update"):
            # Only moderators edit reviews; editing your own approved
            # review would bypass moderation.
            qs = qs if can_moderate else qs.none()
        elif self.action == "destroy":
            qs = qs if can_moderate else qs.filter(customer=user)
        elif not (user.is_authenticated and user.is_staff):
            qs = qs.filter(approved=True)
        product = self.request.query_params.get("product")
        if product:
            qs = qs.filter(product__slug=product)
        return qs

    def create(self, request, *args, **kwargs):
        order_item_id = request.data.get("order_item")
        item = (OrderItem.objects.select_related("order", "variant__product")
                .filter(pk=order_item_id, order__customer=request.user).first())
        if not item or not item.variant:
            return Response({"detail": "Review needs a delivered perfume from your orders."},
                            status=status.HTTP_400_BAD_REQUEST)
        if item.order.status != Order.Status.DELIVERED:
            return Response({"detail": "Reviews are only for delivered orders."},
                            status=status.HTTP_400_BAD_REQUEST)
        review = Review(customer=request.user, product=item.variant.product, order_item=item,
                        rating=request.data.get("rating"), title=request.data.get("title", ""),
                        body=request.data.get("body", ""), approved=False)
        try:
            review.full_clean()
        except Exception as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        review.save()
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
