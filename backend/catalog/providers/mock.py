import json
import os
from decimal import Decimal
from typing import List
from .base import CatalogProvider, CatalogItem


class MockAdapter(CatalogProvider):
    """Mock adapter that reads from JSON fixture."""
    
    def __init__(self):
        self.items = self._load_mock_data()
    
    def _load_mock_data(self) -> List[CatalogItem]:
        """Load mock catalog from JSON fixture."""
        fixture_path = os.path.join(
            os.path.dirname(__file__),
            "..",
            "fixtures",
            "mock_catalog.json",
        )
        
        try:
            with open(fixture_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            
            items = []
            for item_data in data.get("items", []):
                item = CatalogItem(
                    id=item_data["id"],
                    name=item_data["name"],
                    category=item_data["category"],
                    color_hex=item_data["color_hex"],
                    style_tags=item_data["style_tags"],
                    price=Decimal(str(item_data["price"])),
                    image_url=item_data["image_url"],
                    formality_level=item_data["formality_level"],
                    season_tags=item_data["season_tags"],
                    source="mock",
                    brand=item_data.get("brand", "Mock"),
                )
                items.append(item)
            
            return items
        except Exception:
            return []
    
    def get_items(
        self,
        gender: str,
        category: str,
        size: str,
        max_price: Decimal,
        styles: List[str],
        season: str,
    ) -> List[CatalogItem]:
        """Return filtered mock items."""
        filtered = []
        
        for item in self.items:
            # Filter by category
            if item.category != category:
                continue
            
            # Filter by price
            if item.price > max_price:
                continue
            
            # Filter by season
            if season and season not in item.season_tags and "all" not in item.season_tags:
                continue
            
            # Filter by styles
            if styles:
                if not any(style in item.style_tags for style in styles):
                    continue
            
            filtered.append(item)
        
        return filtered[:50]
