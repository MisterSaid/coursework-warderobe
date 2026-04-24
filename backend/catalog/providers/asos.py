import requests
import logging
from decimal import Decimal
from typing import List
from decouple import config
from .base import CatalogProvider, CatalogItem


class ASOSAdapter(CatalogProvider):
    """Adapter for ASOS catalog API via RapidAPI."""
    
    BASE_URL = "https://asos2.p.rapidapi.com/products/v2/list"
    
    # Category mapping: our categories -> ASOS categoryId
    CATEGORY_MAPPING = {
        ("top", "female"): 2623,
        ("top", "male"): 1914,
        ("bottom", "female"): 2631,
        ("bottom", "male"): 1915,
        ("shoes", "female"): 4172,
        ("shoes", "male"): 4209,
        ("accessory", "female"): 1761,
        ("accessory", "male"): 1762,
    }
    
    def get_items(
        self,
        gender: str,
        category: str,
        size: str,
        max_price: Decimal,
        styles: List[str],
        season: str,
    ) -> List[CatalogItem]:
        """Fetch items from ASOS."""
        try:
            api_key = config("ASOS_API_KEY", default="")
            if not api_key or api_key == "":
                logging.getLogger(__name__).info(
                    "asos_disabled_missing_api_key",
                    extra={"provider": "asos"},
                )
                return []
            
            gender_key = gender if gender in ["male", "female"] else "female"
            category_id = self.CATEGORY_MAPPING.get((category, gender_key))
            if not category_id:
                return []
            
            headers = {
                "x-rapidapi-key": api_key,
                "x-rapidapi-host": "asos2.p.rapidapi.com",
            }
            
            params = {
                "store": "US",
                "offset": "0",
                "categoryId": str(category_id),
                "limit": "48",
                "country": "US",
                "sort": "freshness",
                "currency": "USD",
                "sizeSchema": "US",
                "lang": "en-US",
            }
            
            response = requests.get(
                self.BASE_URL,
                headers=headers,
                params=params,
                timeout=8,
            )
            response.raise_for_status()
            
            data = response.json()
            products = data.get("products", [])
            items = []
            
            for product in products:
                try:
                    price_val = product.get("price", {}).get("current", {}).get("value", 0)
                    price = Decimal(str(price_val))
                    
                    if price > max_price:
                        continue
                    
                    image_url = product.get("imageUrl", "")
                    if image_url and not image_url.startswith("http"):
                        image_url = "https://" + image_url
                    
                    brand = product.get("brandName", "ASOS")
                    name = product.get("name", "Unknown")
                    color = product.get("colour", "")
                    
                    style_tags = [brand.lower()] + self._extract_styles(name)
                    
                    item = CatalogItem(
                        id=str(product.get("id", "")),
                        name=name,
                        category=category,
                        color_hex=self._extract_color_hex(color),
                        style_tags=style_tags,
                        price=price,
                        image_url=image_url,
                        formality_level=self._get_formality_level(name),
                        season_tags=["all"],
                        source="asos",
                        brand=brand,
                    )
                    items.append(item)
                except Exception:
                    continue
            
            return items
        except Exception as e:
            print(f"[ASOSAdapter] Error: {e}")
            return []
    
    def _extract_color_hex(self, color_name: str) -> str:
        color_map = {
            "black": "#000000",
            "white": "#FFFFFF",
            "gray": "#808080",
            "grey": "#808080",
            "red": "#FF0000",
            "blue": "#0000FF",
            "green": "#008000",
            "yellow": "#FFFF00",
            "brown": "#8B4513",
            "orange": "#FFA500",
            "purple": "#800080",
            "navy": "#000080",
            "beige": "#F5F5DC",
        }
        color_lower = color_name.lower()
        for key, hex_color in color_map.items():
            if key in color_lower:
                return hex_color
        return "#808080"

    def _extract_styles(self, name: str) -> List[str]:
        styles = []
        name_lower = name.lower()
        mapping = {
            "casual": ["casual", "basic", "jersey"],
            "formal": ["shirt", "suit", "blazer", "trousers"],
            "sporty": ["sport", "nike", "adidas", "gym", "track"],
            "streetwear": ["oversized", "hoodie", "cargo"],
        }
        for style, keywords in mapping.items():
            if any(kw in name_lower for kw in keywords):
                styles.append(style)
        return styles or ["casual"]

    def _get_formality_level(self, name: str) -> int:
        name_lower = name.lower()
        if any(kw in name_lower for kw in ["suit", "formal", "tuxedo"]):
            return 5
        if any(kw in name_lower for kw in ["shirt", "blazer", "chino"]):
            return 4
        if any(kw in name_lower for kw in ["t-shirt", "hoodie", "shorts"]):
            return 2
        return 3
