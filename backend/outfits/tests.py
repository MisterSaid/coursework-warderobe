from django.test import TestCase
from decimal import Decimal
import random

from catalog.providers.base import CatalogItem
from outfits.engine import OutfitEngine


class _StubProfile:
    def __init__(self):
        self.gender = "female"
        self.budget_max = Decimal("10000")
        self.preferred_styles = ["classic"]
        self.clothing_size_top = "M"
        self.clothing_size_bottom = "M"
        self.shoe_size_eu = 38


class _StubCatalogService:
    def __init__(self):
        self.calls = []

    def get_items(self, gender, category, size, max_price, styles, season):
        self.calls.append((category, tuple(styles)))
        if styles:
            if category == "top":
                return [
                    CatalogItem(
                        id="top-1",
                        name="Classic shirt",
                        category="top",
                        color_hex="#FFFFFF",
                        style_tags=["classic"],
                        price=Decimal("100"),
                        image_url="",
                        formality_level=4,
                        season_tags=["all"],
                        source="mock",
                        brand="Brand",
                    )
                ]
            return []

        base = {
            "bottom": CatalogItem(
                id="bottom-1",
                name="Relaxed trousers",
                category="bottom",
                color_hex="#000000",
                style_tags=["casual"],
                price=Decimal("100"),
                image_url="",
                formality_level=3,
                season_tags=["all"],
                source="mock",
                brand="Brand",
            ),
            "shoes": CatalogItem(
                id="shoes-1",
                name="Daily sneakers",
                category="shoes",
                color_hex="#808080",
                style_tags=["casual"],
                price=Decimal("100"),
                image_url="",
                formality_level=2,
                season_tags=["all"],
                source="mock",
                brand="Brand",
            ),
        }
        if category in base:
            return [base[category]]
        return []


class OutfitEngineFallbackTests(TestCase):
    def test_style_fallback_retries_without_styles(self):
        profile = _StubProfile()
        catalog_service = _StubCatalogService()
        engine = OutfitEngine(catalog_service=catalog_service, rng=random.Random(1))
        weather = {"season_hint": "spring", "max_temp": 18, "is_rainy": False}

        outfits = engine.generate(profile, "casual", weather, {})

        self.assertGreater(len(outfits), 0)
        self.assertTrue(engine.last_generation_debug.get("style_fallback_used"))

    def test_accessory_is_optional_when_other_slots_exist(self):
        profile = _StubProfile()
        catalog_service = _StubCatalogService()
        engine = OutfitEngine(catalog_service=catalog_service, rng=random.Random(1))
        weather = {"season_hint": "spring", "max_temp": 18, "is_rainy": False}

        outfits = engine.generate(profile, "casual", weather, {})

        self.assertGreater(len(outfits), 0)
        self.assertIsNone(outfits[0]["accessory"])

# Create your tests here.
