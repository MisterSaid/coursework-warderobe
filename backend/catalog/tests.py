from django.test import TestCase
from decimal import Decimal

from catalog.providers.base import CatalogItem
from catalog.service import CatalogService


class CatalogServiceStyleCompatibilityTests(TestCase):
    def test_classic_preference_matches_formal_item(self):
        service = CatalogService()
        items = [
            CatalogItem(
                id="1",
                name="Formal blazer",
                category="top",
                color_hex="#000000",
                style_tags=["formal"],
                price=Decimal("100"),
                image_url="",
                formality_level=5,
                season_tags=["all"],
                source="mock",
                brand="Brand",
            )
        ]

        filtered = service._filter_items(
            items=items,
            max_price=Decimal("200"),
            styles=["classic"],
        )

        self.assertEqual(len(filtered), 1)

# Create your tests here.
