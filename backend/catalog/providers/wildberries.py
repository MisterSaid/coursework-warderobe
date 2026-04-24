import requests
import logging
from decimal import Decimal
from typing import List
import re
from .base import CatalogProvider, CatalogItem


class WildberriesAdapter(CatalogProvider):
    """Adapter for Wildberries catalog API (Real-time dataset)."""
    
    BASE_URL = "https://catalog.wb.ru/catalog/{shard}/v2/catalog"
    
    # Расширенный маппинг для реального датасета
    SHARD_MAPPING = {
        ("top", "female"): ("zhenshchinam/odezhda/bluzy-i-tuniki", 1),
        ("top", "male"): ("muzhchinam/odezhda/futbolki-i-polo", 2),
        ("bottom", "female"): ("zhenshchinam/odezhda/bryuki", 3),
        ("bottom", "male"): ("muzhchinam/odezhda/bryuki", 4),
        ("shoes", "female"): ("zhenshchinam/obuv", 5),
        ("shoes", "male"): ("muzhchinam/obuv", 6),
        ("accessory", "female"): ("aksessuary", 7),
        ("accessory", "male"): ("aksessuary", 7),
        ("accessory", "unisex"): ("aksessuary", 7),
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
        try:
            gender_key = gender if gender in ["male", "female"] else "female"
            mapping = self.SHARD_MAPPING.get((category, gender_key))
            if not mapping:
                return []
            
            shard, subject_id = mapping
            url = self.BASE_URL.format(shard=shard)
            
            params = {
                "appType": 1,
                "curr": "rub",
                "dest": -1257786,
                "sort": "popular",
                "limit": 100,
                "subject": subject_id,
            }
            
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept": "application/json",
            }
            
            response = requests.get(url, params=params, headers=headers, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            products = data.get("data", {}).get("products", [])
            logging.getLogger(__name__).info(
                "wildberries_response_received",
                extra={
                    "provider": "wildberries",
                    "status_code": response.status_code,
                    "products_count": len(products),
                    "category": category,
                },
            )
            items = []
            
            for product in products:
                try:
                    sizes = product.get("sizes", [])
                    if not sizes: continue
                    
                    price_val = sizes[0].get("price", {}).get("total", 0)
                    price = Decimal(str(price_val)) / 100
                    
                    if price > max_price or price == 0:
                        continue
                    
                    p_id = product["id"]
                    vol = p_id // 100000
                    part = p_id // 1000
                    # Вычисление корзины для фото
                    bn = self._get_basket(vol)
                    img = f"https://basket-{bn:02d}.wbbasket.ru/vol{vol}/part{part}/images/big/1.webp"
                    
                    items.append(CatalogItem(
                        id=str(p_id),
                        name=product.get("name", "Unknown"),
                        category=category,
                        color_hex=self._get_color(product),
                        style_tags=self._get_styles(product),
                        price=price,
                        image_url=img,
                        formality_level=self._get_formality(product),
                        season_tags=["all"],
                        source="wildberries",
                        brand=product.get("brand", "Unknown")
                    ))
                except: continue
                
            return items
        except Exception as e:
            print(f"WB Real Data Error: {e}")
            return []

    def _get_basket(self, vol):
        if vol <= 143: return 1
        elif vol <= 287: return 2
        elif vol <= 431: return 3
        elif vol <= 719: return 4
        elif vol <= 1007: return 5
        elif vol <= 1061: return 6
        elif vol <= 1115: return 7
        elif vol <= 1169: return 8
        elif vol <= 1313: return 9
        elif vol <= 1601: return 10
        elif vol <= 1655: return 11
        elif vol <= 1919: return 12
        elif vol <= 2045: return 13
        elif vol <= 2189: return 14
        elif vol <= 2405: return 15
        elif vol <= 2621: return 16
        elif vol <= 2837: return 17
        return 18

    def _get_color(self, p):
        colors = p.get("colors", [])
        if colors and colors[0].get("color"):
            c = colors[0]["color"]
            return c if c.startswith("#") else f"#{c}"
        return "#808080"

    def _get_styles(self, p):
        name = (p.get("name", "") + p.get("brand", "")).lower()
        res = []
        if any(x in name for x in ["спорт", "adidas", "nike", "puma"]): res.append("sporty")
        if any(x in name for x in ["офис", "деловой", "классич"]): res.append("formal")
        if any(x in name for x in ["casual", "повседнев"]): res.append("casual")
        return res or ["casual"]

    def _get_formality(self, p):
        name = p.get("name", "").lower()
        if "костюм" in name or "пиджак" in name: return 5
        if "футболка" in name: return 1
        return 3
