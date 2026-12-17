# MONTU Employees & Admins — who can do what, and how to add people

Short version: **you (Youssef) are the only Owner/superuser. Every
employee gets their own login, Staff ticked, Superuser NOT ticked, and
exactly one role group.** Roles are enforced in Admin *and* in the API,
so an employee cannot bypass them.

---

## 1. The five roles

| Role | For | Can do | Cannot do |
|---|---|---|---|
| **Owner** (superuser) | Youssef only | Everything: products, offers, orders, settings, users/roles, audit log, delete orders | — (protect this login) |
| **MONTU Manager** | Trusted right hand running the store | Products, bundles, offers, orders (confirm/ship/deliver/cancel), reviews, customers, store settings, stock, view audit log, CSV export | Add/remove users, change roles, delete orders, delete settings |
| **MONTU Order Staff** | Packing / courier / customer calls | View orders, change order status, internal notes, export orders, view products/bundles/customers | Edit prices/products/offers/settings; edit customer address/money on an order |
| **MONTU Inventory Staff** | Counting bottles | View perfumes/bundles, update **stock** numbers, view stock history | See orders/customer details at all; change prices; offers |
| **MONTU Content Staff** | Writing perfume pages, photos, bundles | Add/edit perfumes, variants, collections, bundles; approve reviews | Orders, customers, offers (money), settings |
| Customer | Shoppers | Their own account, orders, wishlist, reviews of delivered orders | Admin (no Admin link is ever shown to them) |

Notes:

- The **group** is what grants permissions. The *role label* on the
  customer/employee profile (Manager / Order Staff / …) must match the
  group so lists read correctly; only you change it.
- Groups are defined in code (`backend/shop/roles.py`) and refreshed by
  `python manage.py setup_roles`, which runs automatically on every
  start/deploy. It never creates accounts and never touches yours.
  In Admin, **Role groups** is view-only (it explains what each role
  can do); changing a role means changing the code, on purpose.
- Technical areas (stock history, saved addresses, wishlists, API
  tokens) are hidden from the Admin home for non-owners. API tokens are
  not shown in Admin at all.

---

## 2. Add an employee (Admin, 2 minutes)

Do this yourself as Owner. Never let an employee create their own
staff account, and never share your login "just for today".

1. Admin → dashboard **Team** card → **Add an employee**
   (or Users → Add user).
2. **Username**: simple and personal, e.g. `sara.orders`.
   **Password**: set a temporary one and give it to them in person;
   they change it after first sign-in (Admin → top-right → Change
   password). Use a different password for every person.
3. Save and continue editing, then fill:
   - First name, email (their real email).
   - **Active** ✔ · **Staff status** ✔ · **Superuser status** ✘
     (superuser is you only — it can see/do everything, including
     creating other superusers).
   - **Groups**: move **one** MONTU group to the chosen side
     (Manager / Order Staff / Inventory Staff / Content Staff).
   - Leave **User permissions** empty — the group already has the
     right permissions.
   - **MONTU profile** at the bottom: set the matching role label and
     their phone.
4. Save. Ask them to sign in at http://localhost:8000/admin/ (later:
   https://your-domain/admin/) and confirm they see only their cards.
5. Tell them the rules: own login only, log out on shared computers,
   customer phone numbers/addresses are private, never export orders
   to personal chats/email.

### Add an employee from the terminal (alternative)

```bash
cd ~/deep-website
docker compose exec backend python manage.py shell
```

```python
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from shop.models import CustomerProfile

User = get_user_model()
user = User.objects.create_user(
    username="sara.orders", email="sara@example.com",
    password="TEMPORARY-PASSWORD-THEY-CHANGE", is_staff=True)
user.groups.add(Group.objects.get(name="مونتو Order Staff"))
CustomerProfile.objects.create(user=user, role="order_staff", phone="")
```

(`is_superuser` stays False — that is the whole point.)

---

## 3. Change someone's role

Admin → Users → their name → change the **group** (remove the old MONTU
group, add the new one) **and** the profile role label to match → Save.
They may need to log out/in to see the new cards. Promote slowly:
Order/Inventory/Content → Manager only when you would trust them with
prices, offers and customer data.

## 4. Someone leaves / lost phone / suspect misuse

1. Admin → Users → their name → **untick Active** → Save.
   They are locked out immediately; history stays intact.
2. If they knew any shared secret (Wi-Fi, courier account), change it.
3. Check **Advanced → Audit log** for order creations/cancellations/
   status changes by their account, and Orders for anything odd.
4. Delete the user only if you are sure; deactivating is safer and
   reversible. Deleting a user also deletes their profile/wishlist and
   unlinks (does not delete) their orders.

## 5. Password resets

- **Employee forgot:** Admin → Users → their name → "change password"
  link next to the password field → set a temporary one → they change
  it after signing in. Or terminal:
  `docker compose exec backend python manage.py changepassword <username>`
- **You forgot the owner password:** same terminal command with
  `youssef` on the laptop/server. There is no email reset for Admin —
  that is deliberate, so a hacked mailbox cannot take the store.
- **Customer forgot:** shop Account → Forgot password (email link;
  works once real email/SMTP is configured — see DEPLOYMENT.md).

## 6. Security rules (non-negotiable)

1. One person = one login. Shared logins destroy the audit trail.
2. Superuser = Youssef only. A manager is *not* a superuser.
3. Least privilege: start narrow, widen only with trust + need.
4. Strong unique passwords; change temporary passwords immediately.
5. Customer data (phones, addresses, CSV exports) stays inside Admin.
6. Review the Users list monthly: deactivate anyone who left.
7. Before launch, confirm the only staff accounts are you + real
   employees (dashboard → Team → All users).

## 7. Audit log — who did what

Advanced → **Audit log** (you and managers can view it) records order
creation, cancellation and every status change with the actor and time.
Django Admin also keeps its own history on each object's page
("History" button). If an order status looks wrong, check there first
before accusing anyone — most surprises are honest misclicks, and
cancel/return stock rules prevent money/stock damage.
