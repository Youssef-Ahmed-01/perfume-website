from django.conf import settings
from django.conf.urls.static import static
from django.urls import path, include
from django.views.generic import RedirectView

from shop.admin import site as admin_site

urlpatterns = [
    path("favicon.ico", RedirectView.as_view(
        url="/static/shop/jackal-favicon-32.png", permanent=True)),
    path("admin/", admin_site.urls),
    path("api/", include("core.urls")),
    path("api/", include("shop.urls")),
]

# Local development only: production serves /media/ from the reverse
# proxy (Caddy) or object storage. See docs/DEPLOYMENT.md.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
