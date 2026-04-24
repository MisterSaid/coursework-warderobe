import requests
from decimal import Decimal
from typing import List
import re
from .base import CatalogProvider, CatalogItem


class WildberriesAdapter(CatalogProvider):
    """Adapter for Wildberries catalog API."""
    
    BASE_URL = "https://catalog.wb.ru/catalog"
    
    # Category mapping: our categories -> WB shard IDs
    CATEGORY_MAPPING = {
        "top": "1001",  # Clothing tops
        "bottom": "1002",  # Clothing bottoms
        "shoes": "18",  # Shoes
        "accessory": "3029",  # Accessories
    }
    
    GENDER_MAPPING = {
        "male": "m",
        "female": "f",
        "unisex": "",
    }
    
    STYLE_TAGS_MAP = {
        "casual": ["повседневный", "casual"],
        "streetwear": ["street", "streetwear"],
        "formal": ["деловой", "formal", "official"],
        "sporty": ["спорт", "sport"],
        "classic": ["классик", "classic"],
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
        """Fetch items from Wildberries."""
        try:
            shard = self.CATEGORY_MAPPING.get(category, "1001")
            
            # Build URL
            url = f"{self.BASE_URL}/{shard}/v2/catalog"
            params = {
                "sort": "popular",
                "page": 1,
                "limit": 50,
            }
            
            if gender != "unisex":
                params["gender"] = self.GENDER_MAPPING.get(gender, "")
            
            response = requests.get(url, params=params, timeout=5)
            response.raise_for_status()
            
            data = response.json()
            items = []
            
            products = data.get("data", {}).get("products", [])
            
            for product in products[:50]:
                try:
                    price = Decimal(str(product.get("salePriceU", 0) / 100))
                    
                    if price > max_price:
                        continue
                    
                    # Extract color from name or use default
                    color_hex = self._extract_color_hex(product.get("name", ""))
                    
                    item = CatalogItem(
                        id=str(product.get("id", "")),
                        name=product.get("name", "Unknown"),
                        category=category,
                        color_hex=color_hex,
                        style_tags=self._extract_styles(product.get("name", "")),
                        price=price,
                        image_url=f"https://images.weserv.nl/?url=https://basket-{product.get('id', 1) % 100:02d}.wbbasket.ru/vol{product.get('id', 1) // 100000}/part{product.get('id', 1) // 1000 % 100}/images/big/1.webp",
                        formality_level=self._get_formality_level(product.get("name", "")),
                        season_tags=self._get_season_tags(season),
                        source="wildberries",
                        brand=product.get("brand", "Unknown"),
                    )
                    items.append(item)
                except Exception:
                    continue
            
            return items
        except Exception:
            return []
    
    def _extract_color_hex(self, name: str) -> str:
        """Extract color from product name heuristically."""
        color_map = {
            "черн": "#000000",
            "белый": "#FFFFFF",
            "серый": "#808080",
            "красный": "#FF0000",
            "синий": "#0000FF",
            "зеленый": "#008000",
            "желтый": "#FFFF00",
            "коричнев": "#8B4513",
            "оранж": "#FFA500",
            "фиолет": "#800080",
        }
        
        name_lower = name.lower()
        for key, color in color_map.items():
            if key in name_lower:
                return color
        
        return "#808080"  # Default gray
    
    def _extract_styles(self, name: str) -> List[str]:
        """Extract style tags from product name."""
        styles = []
        name_lower = name.lower()
        
        for style, keywords in self.STYLE_TAGS_MAP.items():
            for keyword in keywords:
                if keyword in name_lower:
                    styles.append(style)
                    break
        
        return styles or ["casual"]
    
    def _get_formality_level(self, name: str) -> int:
        """Estimate formality level from product name."""
        name_lower = name.lower()
        
        if any(keyword in name_lower for keyword in ["смокинг", "фрак", "деловой", "костюм"]):
            return 5
        elif any(keyword in name_lower for keyword in ["рубашка", "брюки", "жакет"]):
            return 4
        elif any(keyword in name_lower for keyword in ["футболка", "шорты"]):
            return 2
        elif any(keyword in name_lower for keyword in ["спорт", "трек"]):
            return 1
        
        return 3  # Default to medium
    
    def _get_season_tags(self, season: str) -> List[str]:
        """Return season tags."""
        season_map = {
            "spring": ["весна", "spring"],
            "summer": ["лето", "summer"],
            "fall": ["осень", "fall"],
            "winter": ["зима", "winter"],
        }
        return season_map.get(season, ["all"])
