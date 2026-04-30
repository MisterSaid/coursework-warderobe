import json
import logging
from decimal import Decimal
from typing import List
from django.core.cache import cache
from django.db import models

from .models import CachedCatalogItem
from .providers.base import CatalogItem


logger = logging.getLogger(__name__)
STYLE_COMPATIBILITY = {
    "classic": {"classic", "formal", "minimalist", "preppy"},
    "minimalist": {"minimalist", "classic", "formal"},
    "preppy": {"preppy", "classic", "formal"},
    "boho": {"boho", "vintage", "casual"},
    "vintage": {"vintage", "classic", "boho"},
    "casual": {"casual", "streetwear", "sporty", "minimalist"},
    "sporty": {"sporty", "casual", "streetwear"},
    "streetwear": {"streetwear", "casual", "sporty"},
    "formal": {"formal", "classic", "preppy", "minimalist"},
}


class CatalogService:
    """Fetches catalog items from CachedCatalogItem database with caching."""
    
    def __init__(self):
        pass
    
    def get_items(
        self,
        gender: str,
        category: str,
        size: str,
        max_price: Decimal,
        styles: List[str],
        season: str,
    ) -> List[CatalogItem]:
        """Fetch catalog items from database with ORM queries and caching."""
        
        # Generate cache key
        cache_key = self._generate_cache_key(gender, category, size, season)
        
        # Try to get from cache
        cached = cache.get(cache_key)
        if cached:
            return self._deserialize_items(cached)
        
        # Query database
        queryset = CachedCatalogItem.objects.filter(
            category=category,
            gender__in=[gender, "unisex"],  # Include unisex items
        )
        
        # Filter by season using JSONField contains lookup
        if season and season != "all-season":
            queryset = queryset.filter(
                models.Q(season_tags__contains=[season]) 
                | models.Q(season_tags__contains=["all-season"]) 
                | models.Q(season_tags__contains=["all"])
            )
        
        items = []
        for db_item in queryset:
            # Convert CachedCatalogItem ORM model to CatalogItem
            item = CatalogItem(
                id=db_item.external_id,
                name=db_item.name,
                category=db_item.category,
                color_hex=db_item.color_hex,
                style_tags=db_item.style_tags or [],
                price=db_item.price,
                image_url=db_item.image_url,
                formality_level=db_item.formality_level,
                season_tags=db_item.season_tags or [],
                source=db_item.source,
                brand=db_item.brand,
            )
            items.append(item)
        
        # Apply soft filters (price and styles)
        items = self._filter_items(items, max_price, styles)
        
        # Cache the result (TTL = 24 hours = 86400 seconds)
        if items:
            cache.set(cache_key, self._serialize_items(items), 86400)
        
        return items[:50]  # Limit to 50 items
    
    def _filter_items(
        self, items: List[CatalogItem], max_price: Decimal, styles: List[str]
    ) -> List[CatalogItem]:
        """Filter items by price and styles."""
        filtered = []
        
        for item in items:
            if item.price > max_price:
                continue
            
            if styles:
                if not self._matches_styles(item.style_tags, styles):
                    continue
            
            filtered.append(item)
        
        return filtered

    def _matches_styles(self, item_styles: List[str], requested_styles: List[str]) -> bool:
        normalized_item_styles = {self._normalize_style(style) for style in item_styles or []}
        normalized_item_styles.discard("")

        if not normalized_item_styles:
            normalized_item_styles = {"casual"}

        for requested_style in requested_styles:
            normalized_requested = self._normalize_style(requested_style)
            if not normalized_requested:
                continue
            allowed_styles = STYLE_COMPATIBILITY.get(normalized_requested, {normalized_requested})
            if normalized_item_styles & allowed_styles:
                return True

        return False

    def _normalize_style(self, style: str) -> str:
        value = str(style or "").strip().lower()
        aliases = {
            "office": "formal",
            "business": "formal",
            "smart-casual": "classic",
            "sport": "sporty",
        }
        return aliases.get(value, value)
    
    def _generate_cache_key(self, gender: str, category: str, size: str, season: str) -> str:
        """Generate a cache key from parameters."""
        key = f"catalog:{gender}:{category}:{size}:{season}"
        return key
    
    def _serialize_items(self, items: List[CatalogItem]) -> str:
        """Serialize items to JSON for caching."""
        data = []
        for item in items:
            data.append({
                "id": item.id,
                "name": item.name,
                "category": item.category,
                "color_hex": item.color_hex,
                "style_tags": item.style_tags,
                "price": str(item.price),
                "image_url": item.image_url,
                "formality_level": item.formality_level,
                "season_tags": item.season_tags,
                "source": item.source,
                "brand": item.brand,
            })
        return json.dumps(data)
    
    def _deserialize_items(self, data: str) -> List[CatalogItem]:
        """Deserialize items from cached JSON."""
        items = []
        try:
            item_list = json.loads(data)
            for item_data in item_list:
                item = CatalogItem(
                    id=item_data["id"],
                    name=item_data["name"],
                    category=item_data["category"],
                    color_hex=item_data["color_hex"],
                    style_tags=item_data["style_tags"],
                    price=Decimal(item_data["price"]),
                    image_url=item_data["image_url"],
                    formality_level=item_data["formality_level"],
                    season_tags=item_data["season_tags"],
                    source=item_data["source"],
                    brand=item_data["brand"],
                )
                items.append(item)
        except Exception:
            pass
        
        return items

