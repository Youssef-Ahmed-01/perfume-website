"""Customer auth API (DRF token authentication, no new dependencies).

Endpoints (mounted under /api/auth/ in shop/urls.py):
  POST register/        {name, email, password, phone?} -> {token, user}
  POST login/           {email, password}                -> {token, user}
  POST logout/          (Token auth)                     -> {detail}
  GET  me/              (Token auth)                     -> user
  POST forgot-password/ {email} -> always the same generic {detail}
  POST reset-password/  {uid, token, password}           -> {detail}

Notes:
- Email is the username (stored lower-cased, unique). No separate username
  for customers to remember.
- Tokens are DRF authtoken rows: one per user, sent by the frontend as
  `Authorization: Token <key>`. Logout and password reset delete the token,
  so old tokens stop working immediately.
- Forgot-password never reveals whether an email is registered. If it is,
  a Django password-reset token link is emailed. EMAIL IS A STUB until
  SMTP env vars are set (see config/settings.py): with the default console
  backend the reset link is printed to the server log, not delivered.
- Staff/owner accounts are NOT created here; register always makes a
  plain customer profile. Admin access stays separate.
"""
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import serializers, status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from . import services
from .models import CustomerProfile

User = get_user_model()

GENERIC_FORGOT = ("If an account exists for that email, password reset "
                  "instructions have been sent to it.")


class AuthThrottle(AnonRateThrottle):
    scope = "auth"


def user_payload(user):
    profile = getattr(user, "profile", None)
    return {
        "id": user.id,
        "name": user.first_name or user.get_username(),
        "email": user.email,
        "phone": profile.phone if profile else "",
        "role": (CustomerProfile.Role.OWNER if user.is_superuser else
                 profile.role if profile else CustomerProfile.Role.CUSTOMER),
        # Only ever returned to this signed-in user (register/login/me),
        # so the shop can show an Admin link to staff and nobody else.
        "is_staff": bool(user.is_staff),
        "is_superuser": bool(user.is_superuser),
    }


def token_response(user, http_status=status.HTTP_200_OK):
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "user": user_payload(user)}, status=http_status)


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=160, trim_whitespace=True)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(username=email).exists() or \
                User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists. Try signing in.")
        return email

    def validate_phone(self, value):
        if not value.strip():
            return ""
        phone = services.normalize_egyptian_phone(value)
        if not phone:
            raise serializers.ValidationError(
                "Enter a valid Egyptian mobile number, e.g. 01012345678.")
        return phone

    def validate(self, attrs):
        # Run Django password validators against a candidate user so the
        # similarity check can use the name/email.
        candidate = User(username=attrs["email"], email=attrs["email"],
                         first_name=attrs["name"])
        try:
            validate_password(attrs["password"], user=candidate)
        except ValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    with transaction.atomic():
        user = User.objects.create_user(
            username=data["email"], email=data["email"],
            password=data["password"], first_name=data["name"])
        CustomerProfile.objects.create(
            user=user, phone=data["phone"], role=CustomerProfile.Role.CUSTOMER)
    return token_response(user, http_status=status.HTTP_201_CREATED)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def login(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    email = serializer.validated_data["email"].strip().lower()
    user = authenticate(request, username=email,
                        password=serializer.validated_data["password"])
    if user is None:
        # Admin accounts made with createsuperuser may have a username that
        # is not the email; let the owner sign in on the shop by email too.
        account = User.objects.filter(email__iexact=email).first()
        if account is not None and account.username != email:
            user = authenticate(request, username=account.username,
                                password=serializer.validated_data["password"])
    if user is None or not user.is_active:
        # Same message for unknown email and wrong password.
        return Response({"detail": "Email or password is incorrect."},
                        status=status.HTTP_401_UNAUTHORIZED)
    # Make sure older/admin-created users still get a customer profile.
    CustomerProfile.objects.get_or_create(user=user)
    return token_response(user)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout(request):
    # request.auth is the DRF Token when token auth was used; deleting it
    # revokes it everywhere. (Session-auth logout is Django Admin's job.)
    if isinstance(request.auth, Token):
        request.auth.delete()
    return Response({"detail": "Signed out."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(user_payload(request.user))


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def forgot_password(request):
    email = str(request.data.get("email") or "").strip().lower()
    user = None
    if email:
        user = User.objects.filter(username=email, is_active=True).first() or \
            User.objects.filter(email__iexact=email, is_active=True).first()
    if user is not None:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        link = f"{settings.FRONTEND_URL}/account?reset_uid={uid}&reset_token={token}"
        try:
            send_mail(
                subject="Reset your JACKAL password",
                message=(
                    f"Hi {user.first_name or 'there'},\n\n"
                    "Use this link to choose a new JACKAL password:\n"
                    f"{link}\n\n"
                    "If you did not ask for this, you can ignore this email; "
                    "your password will not change.\n\nJACKAL Fragrances"
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception:
            # Never leak delivery/account state to the caller. With the
            # console email stub this prints instead of delivering.
            pass
    # Identical response whether or not the email is registered.
    return Response({"detail": GENERIC_FORGOT})


class ResetPasswordSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def reset_password(request):
    serializer = ResetPasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    invalid = Response(
        {"detail": "This reset link is invalid or has expired. "
                   "Request a new one from Forgot password."},
        status=status.HTTP_400_BAD_REQUEST)
    try:
        user_id = force_str(urlsafe_base64_decode(data["uid"]))
        user = User.objects.get(pk=user_id, is_active=True)
    except (ValueError, TypeError, OverflowError, User.DoesNotExist):
        return invalid
    if not default_token_generator.check_token(user, data["token"]):
        return invalid
    try:
        validate_password(data["password"], user=user)
    except ValidationError as exc:
        return Response({"password": list(exc.messages)},
                        status=status.HTTP_400_BAD_REQUEST)
    with transaction.atomic():
        user.set_password(data["password"])
        user.save(update_fields=["password"])
        # Revoke any existing API token; customer signs in with the new password.
        Token.objects.filter(user=user).delete()
    return Response({"detail": "Password updated. Sign in with your new password."})
