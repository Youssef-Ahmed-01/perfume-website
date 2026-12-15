from rest_framework.pagination import PageNumberPagination


class StandardPagination(PageNumberPagination):
    """12 per page in the shop; clients may ask ?page_size= up to 100
    (bundles/offers/account orders are small lists fetched whole)."""

    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 100
