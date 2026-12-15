"""Employee roles for JACKAL Admin.

Owner    = the single superuser (Youssef). Never share it, never create a
           second superuser for an employee.
Everyone else is a *staff* user (is_staff=True, is_superuser=False) in
exactly one of these Django groups. The group decides what they can see
and change in Django Admin AND in the write API (see shop/views.py).

Run `python manage.py setup_roles` after every deploy (the Docker start
command already does) to create/refresh the groups. It never creates
user accounts and never touches existing users.
"""
from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType

# model label -> actions. Actions: view/add/change/delete.
ROLE_PERMISSIONS = {
    "JACKAL Manager": {
        # Runs the store day to day. Cannot manage users/groups, cannot
        # delete orders, cannot delete store settings.
        "shop.product": ["view", "add", "change", "delete"],
        "shop.productvariant": ["view", "add", "change", "delete"],
        "shop.collection": ["view", "add", "change"],
        "shop.bundle": ["view", "add", "change", "delete"],
        "shop.bundleitem": ["view", "add", "change", "delete"],
        "shop.offer": ["view", "add", "change", "delete"],
        "shop.order": ["view", "change"],
        "shop.orderitem": ["view"],
        "shop.customerprofile": ["view", "change"],
        "shop.address": ["view"],
        "shop.review": ["view", "change", "delete"],
        "shop.wishlistitem": ["view"],
        "shop.storesettings": ["view", "change"],
        "shop.inventorymovement": ["view"],
        "shop.auditlog": ["view"],
        "shop.searchlog": ["view", "delete"],
    },
    "JACKAL Order Staff": {
        # Packs/confirms/ships orders. Sees customer delivery details for
        # orders only; cannot edit products, prices or offers.
        "shop.order": ["view", "change"],
        "shop.orderitem": ["view"],
        "shop.product": ["view"],
        "shop.productvariant": ["view"],
        "shop.bundle": ["view"],
        "shop.customerprofile": ["view"],
        "shop.address": ["view"],
    },
    "JACKAL Inventory Staff": {
        # Counts bottles and updates stock. Price fields are read-only
        # for this role in Admin (see VariantAdmin.get_readonly_fields).
        # No orders, so no customer names/addresses/phone numbers.
        "shop.product": ["view"],
        "shop.productvariant": ["view", "change"],
        "shop.bundle": ["view"],
        "shop.bundleitem": ["view"],
        "shop.inventorymovement": ["view"],
    },
    "JACKAL Content Staff": {
        # Writes perfume pages and bundles, approves reviews.
        # Cannot create offers (money) or touch orders/settings.
        "shop.product": ["view", "add", "change"],
        "shop.productvariant": ["view", "add", "change"],
        "shop.collection": ["view", "add", "change"],
        "shop.bundle": ["view", "add", "change"],
        "shop.bundleitem": ["view", "add", "change", "delete"],
        "shop.review": ["view", "change"],
    },
}

# CustomerProfile.role value that matches each group (label shown in Admin).
GROUP_TO_PROFILE_ROLE = {
    "JACKAL Manager": "manager",
    "JACKAL Order Staff": "order_staff",
    "JACKAL Inventory Staff": "inventory_staff",
    "JACKAL Content Staff": "content_staff",
}


def _permission(model_label, action):
    app_label, model = model_label.split(".")
    content_type = ContentType.objects.get(app_label=app_label, model=model)
    return Permission.objects.get(
        content_type=content_type, codename=f"{action}_{model}")


def sync_roles():
    """Create/refresh the four employee groups. Idempotent.

    Returns {group_name: permission_count}. Does not create, modify or
    delete any user account.
    """
    result = {}
    for group_name, models in ROLE_PERMISSIONS.items():
        group, _ = Group.objects.get_or_create(name=group_name)
        permissions = [
            _permission(model_label, action)
            for model_label, actions in models.items()
            for action in actions
        ]
        group.permissions.set(permissions)
        result[group_name] = len(permissions)
    return result
