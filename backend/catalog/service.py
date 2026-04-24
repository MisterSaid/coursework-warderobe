import hashlib
import json
import logging
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from decimal import Decimal
from typing import List
from django.core.cache import cache

from .providers.base import CatalogItem
from .providers.wildberries import WildberriesAdapter
from .providers.asos import ASOSAdapter
from .providers.mock import MockAdapter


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
        raw_items = self._fetch_from_providers(gender, category, size, max_price, styles, season)
        items = self._filter_items(raw_items, max_price, styles)
        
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
        provider_stats = {}
        
        # Try parallel fetch from WB and ASOS
        with ThreadPoolExecutor(max_workers=2) as executor:
            futures = {
                executor.submit(
                    self._provider_call,
                    "wildberries",
                    self.wb.get_items,
                    gender,
                    category,
                    size,
                    max_price,
                    styles,
                    season,
                ): "wb",
                executor.submit(
                    self._provider_call,
                    "asos",
                    self.asos.get_items,
                    gender,
                    category,
                    size,
                    max_price,
                    styles,
                    season,
                ): "asos",
            }
            
            for future in as_completed(futures):
                provider_name = futures[future]
                try:
                    result = future.result(timeout=12)
                    provider_stats[result["provider"]] = result
                    items.extend(result["items"])
                except Exception as e:
                    logger.warning(
                        "catalog_provider_failed",
                        extra={
                            "provider": provider_name,
                            "error": str(e),
                            "category": category,
                            "gender": gender,
                            "size": size,
                        },
                    )
                    continue
        
        # Deduplicate by name similarity
        items = self._deduplicate(items)
        
        # If no items from real providers, fall back to mock
        if not items:
            logger.info(
                "catalog_real_providers_empty",
                extra={
                    "category": category,
                    "gender": gender,
                    "size": size,
                    "styles": styles,
                    "season": season,
                    "provider_stats": provider_stats,
                },
            )
            try:
                items = self.mock.get_items(gender, category, size, max_price, styles, season)
            except Exception as e:
                logger.exception(
                    "catalog_mock_provider_failed",
                    extra={"category": category, "gender": gender, "size": size},
                )
                items = []

        return items[:50]  # Limit to 50 items

    def _provider_call(self, provider_name, provider_method, *args):
        started = time.perf_counter()
        try:
            items = provider_method(*args)
            latency_ms = round((time.perf_counter() - started) * 1000, 2)
            logger.info(
                "catalog_provider_result",
                extra={
                    "provider": provider_name,
                    "items_count": len(items),
                    "latency_ms": latency_ms,
                },
            )
            return {
                "provider": provider_name,
                "items": items,
                "items_count": len(items),
                "latency_ms": latency_ms,
                "status": "ok",
            }
        except Exception as error:
            latency_ms = round((time.perf_counter() - started) * 1000, 2)
            logger.warning(
                "catalog_provider_error",
                extra={
                    "provider": provider_name,
                    "latency_ms": latency_ms,
                    "error": str(error),
                },
            )
            return {
                "provider": provider_name,
                "items": [],
                "items_count": 0,
                "latency_ms": latency_ms,
                "status": "error",
                "error": str(error),
            }
    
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
