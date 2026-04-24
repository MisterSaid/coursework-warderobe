from __future__ import annotations

import colorsys
import logging
import math
import random
from decimal import Decimal
from itertools import combinations
from statistics import mean
from typing import Any

from catalog.providers.base import CatalogItem
from catalog.service import CatalogService
from users.models import UserProfile


OUTFIT_SLOTS = ("top", "bottom", "shoes", "accessory")
REQUIRED_OUTFIT_SLOTS = ("top", "bottom", "shoes")
OPTIONAL_OUTFIT_SLOTS = ("accessory",)
MAX_ITEMS_PER_SLOT = 40
MAX_CANDIDATE_OUTFITS = 200
TOP_SCORED_POOL = 100
MAX_OUTFITS_PER_CLUSTER = 4
MAX_RESULTS = 50
DEFAULT_OCCASION = "casual"
DEFAULT_STYLE = "casual"
NEUTRAL_HEXES = {
    "#000000",
    "#FFFFFF",
    "#808080",
    "#C8B89A",
    "#F5F5DC",
    "#2F4F4F",
}
STYLE_ORDER = [
    "casual",
    "classic",
    "streetwear",
    "sporty",
    "minimalist",
    "boho",
    "preppy",
    "vintage",
]
STYLE_INDEX = {style: index for index, style in enumerate(STYLE_ORDER)}
STYLE_MATRIX = [
    [1.0, 0.5, 0.8, 0.7, 0.8, 0.7, 0.7, 0.6],
    [0.5, 1.0, 0.3, 0.2, 0.8, 0.3, 0.9, 0.6],
    [0.8, 0.3, 1.0, 0.8, 0.5, 0.4, 0.4, 0.5],
    [0.7, 0.2, 0.8, 1.0, 0.6, 0.2, 0.4, 0.3],
    [0.8, 0.8, 0.5, 0.6, 1.0, 0.3, 0.6, 0.4],
    [0.7, 0.3, 0.4, 0.2, 0.3, 1.0, 0.3, 0.8],
    [0.7, 0.9, 0.4, 0.4, 0.6, 0.3, 1.0, 0.5],
    [0.6, 0.6, 0.5, 0.3, 0.4, 0.8, 0.5, 1.0],
]
OCCASION_FORMALITY = {
    "casual": 2.0,
    "home": 1.5,
    "sport": 1.0,
    "work": 3.5,
    "date": 3.0,
    "party": 4.0,
    "formal": 4.5,
}
OCCASION_ALLOWED_STYLES = {
    "casual": ["casual", "minimalist", "streetwear", "boho", "vintage", "preppy"],
    "work": ["classic", "minimalist", "preppy"],
    "date": ["classic", "minimalist", "boho", "casual", "vintage"],
    "party": ["streetwear", "vintage", "boho", "preppy", "classic"],
    "sport": ["sporty"],
    "formal": ["classic", "preppy"],
    "home": ["casual", "sporty", "minimalist"],
}
SEASON_TAG_ALIASES = {
    "fall": "autumn",
    "autumn": "autumn",
    "all": "all-season",
    "all-season": "all-season",
}
RAIN_UNFRIENDLY_HINTS = ("suede", "замша")
logger = logging.getLogger(__name__)


class OutfitEngine:
    def __init__(
        self,
        catalog_service: CatalogService | None = None,
        rng: random.Random | None = None,
    ) -> None:
        self.catalog_service = catalog_service or CatalogService()
        self.rng = rng or random.Random()

    def generate(
        self,
        user_profile: UserProfile,
        occasion: str,
        weather: dict[str, Any],
        locked_slots: dict[str, CatalogItem] | None = None,
    ) -> list[dict[str, Any]]:
        self.last_generation_debug = {}
        locked_slots = locked_slots or {}
        normalized_occasion = self._normalize_occasion(occasion)
        candidates = self._fetch_candidates(user_profile, weather, locked_slots)
        filtered_candidates = self._apply_hard_filters(candidates, weather)
        self.last_generation_debug["filtered_counts"] = {
            slot: len(items) for slot, items in filtered_candidates.items()
        }

        empty_required_slots = [
            slot for slot in REQUIRED_OUTFIT_SLOTS if not filtered_candidates.get(slot)
        ]
        empty_optional_slots = [
            slot for slot in OPTIONAL_OUTFIT_SLOTS if not filtered_candidates.get(slot)
        ]
        self.last_generation_debug["empty_required_slots"] = empty_required_slots
        self.last_generation_debug["empty_optional_slots"] = empty_optional_slots

        weather_relaxed_slots = []
        for slot in empty_required_slots:
            # If weather filtering removed the whole required slot, degrade gracefully
            # to unfiltered candidates instead of returning zero outfits.
            if candidates.get(slot):
                filtered_candidates[slot] = candidates[slot]
                weather_relaxed_slots.append(slot)

        if weather_relaxed_slots:
            self.last_generation_debug["weather_relaxed_slots"] = weather_relaxed_slots
            self.last_generation_debug["filtered_counts_after_weather_relax"] = {
                slot: len(items) for slot, items in filtered_candidates.items()
            }
            empty_required_slots = [
                slot for slot in REQUIRED_OUTFIT_SLOTS if not filtered_candidates.get(slot)
            ]
            self.last_generation_debug["empty_required_slots"] = empty_required_slots

        if empty_required_slots:
            logger.info(
                "outfit_generation_empty",
                extra={
                    "event": "outfit_generation_empty",
                    "empty_slots": empty_required_slots,
                    "optional_empty_slots": empty_optional_slots,
                    "weather": weather,
                },
            )
            return []

        for slot in OPTIONAL_OUTFIT_SLOTS:
            if not filtered_candidates.get(slot):
                filtered_candidates[slot] = [None]

        candidate_outfits = self._sample_candidate_outfits(filtered_candidates)
        scored_outfits = [
            self._score_outfit(candidate_outfit, normalized_occasion)
            for candidate_outfit in candidate_outfits
        ]
        scored_outfits.sort(key=lambda outfit: outfit["total_score"], reverse=True)

        diverse_outfits = self._apply_diversity_filter(scored_outfits[:TOP_SCORED_POOL])
        diverse_outfits.sort(key=lambda outfit: outfit["total_score"], reverse=True)
        return diverse_outfits[:MAX_RESULTS]

    def _fetch_candidates(
        self,
        user_profile: UserProfile,
        weather: dict[str, Any],
        locked_slots: dict[str, CatalogItem],
    ) -> dict[str, list[CatalogItem]]:
        season = self._catalog_service_season(weather.get("season_hint"))
        styles = list(user_profile.preferred_styles or [])
        max_price = Decimal(user_profile.budget_max)
        self.last_generation_debug["requested_styles"] = styles
        self.last_generation_debug["season"] = season
        candidates = self._fetch_candidates_with_styles(
            user_profile=user_profile,
            season=season,
            max_price=max_price,
            locked_slots=locked_slots,
            styles=styles,
        )
        self.last_generation_debug["strict_counts"] = {
            slot: len(items) for slot, items in candidates.items()
        }
        empty_slots = [slot for slot in OUTFIT_SLOTS if not candidates.get(slot)]
        if not empty_slots or not styles:
            return candidates

        relaxed_candidates = self._fetch_candidates_with_styles(
            user_profile=user_profile,
            season=season,
            max_price=max_price,
            locked_slots=locked_slots,
            styles=[],
        )
        self.last_generation_debug["style_fallback_used"] = True
        self.last_generation_debug["style_fallback_slots"] = empty_slots
        self.last_generation_debug["relaxed_counts"] = {
            slot: len(items) for slot, items in relaxed_candidates.items()
        }

        for slot in empty_slots:
            if slot in locked_slots:
                continue
            candidates[slot] = relaxed_candidates.get(slot, [])

        return candidates

    def _fetch_candidates_with_styles(
        self,
        user_profile: UserProfile,
        season: str,
        max_price: Decimal,
        locked_slots: dict[str, CatalogItem],
        styles: list[str],
    ) -> dict[str, list[CatalogItem]]:
        candidates: dict[str, list[CatalogItem]] = {}

        for slot in OUTFIT_SLOTS:
            if slot in locked_slots:
                candidates[slot] = [locked_slots[slot]]
                continue

            try:
                items = self.catalog_service.get_items(
                    gender=user_profile.gender,
                    category=slot,
                    size=self._size_for_slot(user_profile, slot),
                    max_price=max_price,
                    styles=styles,
                    season=season,
                )
            except Exception:
                items = []

            candidates[slot] = items[:MAX_ITEMS_PER_SLOT]
        return candidates

    def _apply_hard_filters(
        self,
        candidates: dict[str, list[CatalogItem]],
        weather: dict[str, Any],
    ) -> dict[str, list[CatalogItem]]:
        max_temp = self._coerce_float(weather.get("max_temp"), 20.0)
        is_rainy = bool(weather.get("is_rainy"))
        filtered_candidates: dict[str, list[CatalogItem]] = {}

        for slot, items in candidates.items():
            filtered_candidates[slot] = [
                item for item in items if self._passes_weather_filters(item, max_temp, is_rainy)
            ]

        return filtered_candidates

    def _passes_weather_filters(
        self,
        item: CatalogItem,
        max_temp: float,
        is_rainy: bool,
    ) -> bool:
        season_tags = self._normalized_season_tags(item.season_tags)

        if max_temp > 20 and season_tags == {"winter"}:
            return False

        if max_temp < 5 and season_tags == {"summer"}:
            return False

        if is_rainy and any(hint in item.name.lower() for hint in RAIN_UNFRIENDLY_HINTS):
            return False

        return True

    def _sample_candidate_outfits(
        self,
        candidates: dict[str, list[CatalogItem | None]],
    ) -> list[dict[str, CatalogItem | None]]:
        total_combinations = math.prod(len(candidates[slot]) for slot in OUTFIT_SLOTS)
        if total_combinations <= 0:
            return []

        sample_size = min(MAX_CANDIDATE_OUTFITS, total_combinations)
        sampled_indexes = self.rng.sample(range(total_combinations), sample_size)
        return [self._decode_combination_index(index, candidates) for index in sampled_indexes]

    def _decode_combination_index(
        self,
        index: int,
        candidates: dict[str, list[CatalogItem | None]],
    ) -> dict[str, CatalogItem | None]:
        outfit: dict[str, CatalogItem | None] = {}
        remaining = index

        for slot in reversed(OUTFIT_SLOTS):
            slot_candidates = candidates[slot]
            slot_index = remaining % len(slot_candidates)
            remaining //= len(slot_candidates)
            outfit[slot] = slot_candidates[slot_index]

        return {slot: outfit[slot] for slot in OUTFIT_SLOTS}

    def _score_outfit(
        self,
        outfit: dict[str, CatalogItem | None],
        occasion: str,
    ) -> dict[str, Any]:
        items = [outfit[slot] for slot in OUTFIT_SLOTS if outfit.get(slot) is not None]
        color_value = self.color_score(items)
        style_value = self.style_score(items)
        formality_value = self.formality_score(items, occasion)
        trend_value = self.trend_score(items)
        occasion_value = self.occasion_score(items, occasion)
        total_value = (
            0.30 * color_value
            + 0.25 * style_value
            + 0.20 * formality_value
            + 0.15 * trend_value
            + 0.10 * occasion_value
        )

        return {
            "top": outfit["top"],
            "bottom": outfit["bottom"],
            "shoes": outfit["shoes"],
            "accessory": outfit["accessory"],
            "color_score": round(color_value, 4),
            "style_score": round(style_value, 4),
            "formality_score": round(formality_value, 4),
            "trend_score": round(trend_value, 4),
            "occasion_score": round(occasion_value, 4),
            "total_score": round(total_value, 4),
            "total_price": sum((item.price for item in items), Decimal("0")),
        }

    def color_score(self, items: list[CatalogItem]) -> float:
        color_data = [self._color_profile(item.color_hex) for item in items]
        saturated_colors = [color for color in color_data if not color["is_neutral"]]

        if not saturated_colors:
            return 1.0

        if len(saturated_colors) == 1:
            return 1.0

        normalized_diffs = []
        raw_diffs = []
        hues = [color["hue"] for color in saturated_colors]

        for left_hue, right_hue in combinations(hues, 2):
            raw_diff = abs(left_hue - right_hue)
            normalized_diffs.append(min(raw_diff, 360.0 - raw_diff))
            raw_diffs.append(raw_diff)

        max_diff = max(normalized_diffs)

        if max_diff < 15:
            score = 0.95
        elif max_diff < 30:
            score = 0.85
        elif any(165 <= diff <= 195 for diff in raw_diffs) or any(
            165 <= diff <= 180 for diff in normalized_diffs
        ):
            score = 0.80
        elif any(140 <= diff <= 160 for diff in normalized_diffs) or any(
            200 <= diff <= 220 for diff in raw_diffs
        ):
            score = 0.75
        elif all(105 <= diff <= 135 for diff in normalized_diffs):
            score = 0.70
        else:
            score = 0.40

        if len(saturated_colors) > 2:
            score *= 0.7

        return round(self._clamp(score), 4)

    def style_score(self, items: list[CatalogItem]) -> float:
        pair_scores = []

        for left_item, right_item in combinations(items, 2):
            left_style = self._primary_style(left_item)
            right_style = self._primary_style(right_item)
            left_index = STYLE_INDEX[left_style]
            right_index = STYLE_INDEX[right_style]
            pair_scores.append(STYLE_MATRIX[left_index][right_index])

        if not pair_scores:
            return 1.0

        return min(pair_scores)

    def formality_score(self, items: list[CatalogItem], occasion: str) -> float:
        formality_levels = [float(item.formality_level) for item in items]
        average_formality = mean(formality_levels)
        spread = max(formality_levels) - min(formality_levels)
        target = OCCASION_FORMALITY[self._normalize_occasion(occasion)]
        target_diff = abs(average_formality - target)

        if spread <= 1:
            spread_score = 1.0
        elif spread <= 1.5:
            spread_score = 0.8
        elif spread <= 2:
            spread_score = 0.5
        else:
            spread_score = 0.2

        if target_diff <= 0.5:
            target_score = 1.0
        elif target_diff <= 1:
            target_score = 0.8
        elif target_diff <= 2:
            target_score = 0.5
        else:
            target_score = 0.2

        return round((spread_score + target_score) / 2, 4)

    def trend_score(self, items: list[CatalogItem]) -> float:
        source_scores = {
            "asos": 0.75,
            "wildberries": 0.65,
            "mock": 0.50,
        }
        return round(
            mean(source_scores.get(item.source.lower(), 0.50) for item in items),
            4,
        )

    def occasion_score(self, items: list[CatalogItem], occasion: str) -> float:
        allowed_styles = set(OCCASION_ALLOWED_STYLES[self._normalize_occasion(occasion)])
        item_scores = []

        for item in items:
            style_tags = [style.lower() for style in (item.style_tags or [DEFAULT_STYLE])]
            item_scores.append(1.0 if any(style in allowed_styles for style in style_tags) else 0.3)

        return round(mean(item_scores), 4)

    def _apply_diversity_filter(
        self,
        outfits: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        selected_outfits: list[dict[str, Any]] = []
        cluster_counts: dict[tuple[str, str], int] = {}

        for outfit in outfits:
            cluster_key = (
                self._dominant_color_bucket(outfit),
                self._primary_style(outfit["top"]),
            )

            if cluster_counts.get(cluster_key, 0) >= MAX_OUTFITS_PER_CLUSTER:
                continue

            cluster_counts[cluster_key] = cluster_counts.get(cluster_key, 0) + 1
            selected_outfits.append(outfit)

            if len(selected_outfits) >= MAX_RESULTS:
                break

        return selected_outfits

    def _dominant_color_bucket(self, outfit: dict[str, Any]) -> str:
        color_profiles = []
        for slot in OUTFIT_SLOTS:
            item = outfit.get(slot)
            if item is None:
                continue
            color_profiles.append(self._color_profile(item.color_hex))
        saturated_profiles = [profile for profile in color_profiles if not profile["is_neutral"]]

        if not saturated_profiles:
            return "neutral"

        dominant_color = max(
            saturated_profiles,
            key=lambda profile: (profile["saturation"], profile["value"]),
        )
        hue = dominant_color["hue"]

        if hue < 15 or hue >= 345:
            return "red"
        if hue < 45:
            return "orange"
        if hue < 75:
            return "yellow"
        if hue < 150:
            return "green"
        if hue < 195:
            return "cyan"
        if hue < 255:
            return "blue"
        return "purple"

    def _color_profile(self, color_hex: str) -> dict[str, float | bool]:
        normalized_hex = self._normalize_hex(color_hex)
        red = int(normalized_hex[1:3], 16) / 255.0
        green = int(normalized_hex[3:5], 16) / 255.0
        blue = int(normalized_hex[5:7], 16) / 255.0
        hue, saturation, value = colorsys.rgb_to_hsv(red, green, blue)

        return {
            "hex": normalized_hex,
            "hue": hue * 360.0,
            "saturation": saturation,
            "value": value,
            "is_neutral": saturation < 0.15 or normalized_hex.upper() in NEUTRAL_HEXES,
        }

    def _primary_style(self, item: CatalogItem) -> str:
        if not item.style_tags:
            return DEFAULT_STYLE

        primary_style = item.style_tags[0].strip().lower()
        return primary_style if primary_style in STYLE_INDEX else DEFAULT_STYLE

    def _normalize_occasion(self, occasion: str) -> str:
        normalized = (occasion or DEFAULT_OCCASION).strip().lower()
        return normalized if normalized in OCCASION_FORMALITY else DEFAULT_OCCASION

    def _size_for_slot(self, user_profile: UserProfile, slot: str) -> str:
        if slot == "top":
            return user_profile.clothing_size_top
        if slot == "bottom":
            return user_profile.clothing_size_bottom
        if slot == "shoes":
            return str(user_profile.shoe_size_eu)
        return user_profile.clothing_size_top

    def _catalog_service_season(self, season_hint: Any) -> str:
        season = str(season_hint or "spring").strip().lower()
        return "fall" if season in {"fall", "autumn"} else season or "spring"

    def _normalized_season_tags(self, season_tags: list[str]) -> set[str]:
        normalized_tags = set()

        for tag in season_tags or []:
            lowered_tag = str(tag).strip().lower()
            normalized_tags.add(SEASON_TAG_ALIASES.get(lowered_tag, lowered_tag))

        return normalized_tags

    def _normalize_hex(self, color_hex: str) -> str:
        value = (color_hex or "").strip().lstrip("#")
        if len(value) == 3:
            value = "".join(character * 2 for character in value)

        try:
            if len(value) != 6:
                raise ValueError("Invalid color.")
            int(value, 16)
        except (TypeError, ValueError):
            value = "808080"

        return f"#{value.upper()}"

    def _coerce_float(self, value: Any, default: float) -> float:
        try:
            return float(value)
        except (TypeError, ValueError):
            return default

    def _clamp(self, value: float) -> float:
        return max(0.0, min(1.0, value))
