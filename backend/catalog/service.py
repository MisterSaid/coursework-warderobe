import hashlib
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from decimal import Decimal
from typing import List
from django.core.cache import cache
from decouple import config

from .providers.base import CatalogItem
from .providers.wildberries import WildberriesAdapter
from .providers.asos import ASOSAdapter
from .providers.mock import MockAdapter


class CatalogService:
    """Orchestrates catalog fetching from multiple providers with caching."""
    
    def __init__(self):
        self.wb = WildberriesAdapter()
        self.asos = ASOSAdapter()
        self.mock = MockAdapter()
    
    def get_items(
        self,
        gender: str,
        category: str,
        size: str,
        max_price: Decimal,
        styles: List[str],
        season: str,
    ) -> List[CatalogItem]:
        """Fetch catalog items with caching and provider orchestration."""
        
        # Generate cache key
        cache_key = self._generate_cache_key(gender, category, size, season)
        
        # Try to get from cache
        cached = cache.get(cache_key)
        if cached:
            items = self._deserialize_items(cached)
            return self._filter_items(items, max_price, styles)
        
        # Run providers in parallel
        items = self._fetch_from_providers(gender, category, size, max_price, styles, season)
        
        # Cache the result (TTL = 24 hours = 86400 seconds)
        if items:
            cache.set(cache_key, self._serialize_items(items), 86400)
        
        return items
    
    def _fetch_from_providers(
        self,
        gender: str,
        category: str,
        size: str,
        max_price: Decimal,
        styles: List[str],
        season: str,
    ) -> List[CatalogItem]:
        """Fetch from multiple providers in parallel."""
        items = []
        
        # Try parallel fetch from WB and ASOS
        with ThreadPoolExecutor(max_workers=2) as executor:
            futures = {
                executor.submit(
                    self.wb.get_items, gender, category, size, max_price, styles, season
                ): "wb",
                executor.submit(
                    self.asos.get_items, gender, category, size, max_price, styles, season
                ): "asos",
            }
            
            for future in as_completed(futures):
                try:
                    result = future.result(timeout=5)
                    items.extend(result)
                except Exception:
                    continue
        
        # Deduplicate by name similarity
        items = self._deduplicate(items)
        
        # If no items from real providers, fall back to mock
        if not items:
            items = self.mock.get_items(gender, category, size, max_price, styles, season)
        
        return items[:50]  # Limit to 50 items
    
    def _deduplicate(self, items: List[CatalogItem]) -> List[CatalogItem]:
        """Deduplicate items by name similarity."""
        seen = {}
        deduplicated = []
        
        for item in items:
            # Create a normalized key (lowercase, remove spaces)
            key = item.name.lower().replace(" ", "")[:30]
            
            if key not in seen:
                seen[key] = item
                deduplicated.append(item)
        
        return deduplicated
    
    def _filter_items(
        self, items: List[CatalogItem], max_price: Decimal, styles: List[str]
    ) -> List[CatalogItem]:
        """Filter items by price and styles."""
        filtered = []
        
        for item in items:
            if item.price > max_price:
                continue
            
            if styles:
                if not any(style in item.style_tags for style in styles):
                    continue
            
            filtered.append(item)
        
        return filtered
    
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
