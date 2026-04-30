#!/usr/bin/env python
"""Convert mock_catalog.json to Django fixture format."""
import json
import os

# Load existing mock catalog
fixture_path = os.path.join(
    os.path.dirname(__file__),
    "catalog",
    "fixtures",
    "mock_catalog.json",
)

with open(fixture_path, "r", encoding="utf-8") as f:
    data = json.load(f)

# Convert to Django fixture format
fixtures = []
pk = 1

for item_data in data.get("items", []):
    fixture = {
        "model": "catalog.cachedcatalogitem",
        "pk": pk,
        "fields": {
            "external_id": item_data["id"],
            "gender": "unisex",  # Default all items to unisex
            "name": item_data["name"],
            "category": item_data["category"],
            "color_hex": item_data["color_hex"],
            "style_tags": item_data["style_tags"],
            "price": item_data["price"],
            "image_url": item_data["image_url"],
            "formality_level": item_data["formality_level"],
            "season_tags": item_data["season_tags"],
            "source": "mock",
            "brand": item_data.get("brand", "Mock Brand"),
        }
    }
    fixtures.append(fixture)
    pk += 1

# Write Django fixture
output_path = os.path.join(
    os.path.dirname(__file__),
    "catalog",
    "fixtures",
    "catalog_items.json",
)

with open(output_path, "w", encoding="utf-8") as f:
    json.dump(fixtures, f, indent=2, ensure_ascii=False)

print(f"✓ Generated {len(fixtures)} fixtures in {output_path}")
