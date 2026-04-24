from django.contrib import admin
from .models import CachedCatalogItem


@admin.register(CachedCatalogItem)
class CachedCatalogItemAdmin(admin.ModelAdmin):
    list_display = ["name", "category", "source", "price", "brand", "created_at"]
    list_filter = ["category", "source", "price"]
    search_fields = ["name", "brand"]
    readonly_fields = ["external_id", "created_at", "updated_at"]

