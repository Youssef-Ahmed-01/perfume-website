"""Create/refresh JACKAL employee groups (Manager / Order / Inventory / Content).

Safe to run repeatedly and on every deploy: it only sets group
permissions. It never creates user accounts and never touches the
owner (superuser) account. See docs/EMPLOYEES-AND-ADMINS.md.
"""
from django.core.management.base import BaseCommand

from shop.roles import sync_roles


class Command(BaseCommand):
    help = "Create/refresh JACKAL employee role groups (no user accounts are created)."

    def handle(self, *args, **options):
        for name, count in sync_roles().items():
            self.stdout.write(f"{name}: {count} permissions")
        self.stdout.write(self.style.SUCCESS(
            "Employee role groups are ready. Add people in Admin > Users "
            "(staff ticked, superuser NOT ticked, one JACKAL group)."))
