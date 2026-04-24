from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import Decimal
from typing import List


@dataclass
class CatalogItem:
    """Represents a catalog item from any source."""
    id: str
    name: str
    category: str  # top, bottom, shoes, accessory
    color_hex: str
    style_tags: List[str]
    price: Decimal
    image_url: str
    formality_level: int  # 1-5
    season_tags: List[str]
    source: str  # 'wildberries', 'asos', 'mock'
    brand: str


class CatalogProvider(ABC):
    """Abstract base class for catalog providers."""
    
    @abstractmethod
    def get_items(
        self,
        gender: str,  # 'male', 'female', 'unisex'
        category: str,  # 'top', 'bottom', 'shoes', 'accessory'
        size: str,  # 'XS', 'S', 'M', 'L', 'XL', 'XXL'
        max_price: Decimal,
        styles: List[str],  # e.g. ['casual', 'streetwear']
        season: str,  # 'spring', 'summer', 'fall', 'winter'
    ) -> List[CatalogItem]:
        """Fetch items from the catalog source."""
        pass
