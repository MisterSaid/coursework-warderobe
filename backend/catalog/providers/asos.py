import requests
from decimal import Decimal
from typing import List
from decouple import config
from .base import CatalogProvider, CatalogItem


class ASOSAdapter(CatalogProvider):
    """Adapter for ASOS catalog API via RapidAPI."""
    
    BASE_URL = "https://asos2.p.rapidapi.com/products/v2/list"
    
    # Category mapping: our categories -> ASOS categoryId
    CATEGORY_MAPPING = {
        "top": "27",  # Tops/Shirts
        "bottom": "29",  # Trousers/Shorts
        "shoes": "1182",  # Shoes
        "accessory": "1025",  # Accessories
    }
    
    GENDER_MAPPING = {
        "male": "1",
        "female": "2",
        "unisex": "3",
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
            if not api_key:
                return []
            
            category_id = self.CATEGORY_MAPPING.get(category, "27")
            gender_id = self.GENDER_MAPPING.get(gender, "3")
            
            headers = {
                "x-rapidapi-key": api_key,
                "x-rapidapi-host": "asos2.p.rapidapi.com",
            }
            
            params = {
                "categoryId": category_id,
                "lang": "en",
                "country": "RU",
                "store": "ASOS",
                "limit": 50,
                "offset": 0,
                "rowLimit": 50,
            }
            
            response = requests.get(
                self.BASE_URL,
                headers=headers,
                params=params,
                timeout=5,
            )
            response.raise_for_status()
            
            data = response.json()
            items = []
            
            products = data.get("products", [])
            
            for product in products[:50]:
                try:
                    price = Decimal(str(product.get("price", {}).get("current", 0)))
                    
                    if price > max_price:
                        continue
                    
                    item = CatalogItem(
                        id=str(product.get("id", "")),
                        name=product.get("name", "Unknown"),
                        category=category,
                        color_hex=self._extract_color_hex(product.get("colour", "")),
                        style_tags=product.get("baseColour", "").lower().split(","),
                        price=price,
                        image_url=product.get("imageUrl", "https://picsum.photos/300/400?random=1"),
                        formality_level=3,
                        season_tags=[season],
                        source="asos",
                        brand=product.get("brandName", "ASOS"),
                    )
                    items.append(item)
                except Exception:
                    continue
            
            return items
        except Exception:
            return []
    
    def _extract_color_hex(self, color_name: str) -> str:
        """Convert color name to hex."""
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
        }
        
        color_lower = color_name.lower()
        for key, hex_color in color_map.items():
            if key in color_lower:
                return hex_color
        
        return "#808080"  # Default gray
