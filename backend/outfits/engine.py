from __future__ import annotations

import colorsys
import math
import random
from collections import Counter, defaultdict
from dataclasses import dataclass
from decimal import Decimal
from itertools import combinations
from statistics import mean
from typing import Any

from catalog.providers.base import CatalogItem
from catalog.service import CatalogService
from users.models import UserProfile


@dataclass
class Outfit:
    top: CatalogItem
    bottom: CatalogItem
    shoes: CatalogItem
    accessory: CatalogItem
    total_score: float
    color_score: float
    style_score: float
    formality_score: float
    trend_score: float
    total_price: Decimal


STYLE_MATRIX: dict[str, dict[str, float]] = {
    "casual": {
        "casual": 1.0,
        "classic": 0.5,
        "streetwear": 0.8,
        "sporty": 0.7,
        "minimalist": 0.8,
        "boho": 0.7,
        "preppy": 0.7,
        "vintage": 0.6,
    },
    "classic": {
        "casual": 0.5,
        "classic": 1.0,
        "streetwear": 0.3,
        "sporty": 0.2,
        "minimalist": 0.8,
        "boho": 0.3,
        "preppy": 0.9,
        "vintage": 0.6,
    },
    "streetwear": {
        "casual": 0.8,
        "classic": 0.3,
        "streetwear": 1.0,
        "sporty": 0.8,
        "minimalist": 0.5,
        "boho": 0.4,
        "preppy": 0.4,
        "vintage": 0.5,
    },
    "sporty": {
        "casual": 0.7,
        "classic": 0.2,
        "streetwear": 0.8,
        "sporty": 1.0,
        "minimalist": 0.6,
        "boho": 0.2,
        "preppy": 0.4,
        "vintage": 0.3,
    },
    "minimalist": {
        "casual": 0.8,
        "classic": 0.8,
        "streetwear": 0.5,
        "sporty": 0.6,
        "minimalist": 1.0,
        "boho": 0.3,
        "preppy": 0.6,
        "vintage": 0.4,
    },
    "boho": {
        "casual": 0.7,
        "classic": 0.3,
        "streetwear": 0.4,
        "sporty": 0.2,
        "minimalist": 0.3,
        "boho": 1.0,
        "preppy": 0.3,
        "vintage": 0.8,
    },
    "preppy": {
        "casual": 0.7,
        "classic": 0.9,
        "streetwear": 0.4,
        "sporty": 0.4,
        "minimalist": 0.6,
        "boho": 0.3,
        "preppy": 1.0,
        "vintage": 0.5,
    },
    "vintage": {
        "casual": 0.6,
        "classic": 0.6,
        "streetwear": 0.5,
        "sporty": 0.3,
        "minimalist": 0.4,
        "boho": 0.8,
        "preppy": 0.5,
        "vintage": 1.0,
    },
}

OCCASION_FORMALITY: dict[str, float] = {
    "casual": 2.0,
    "work": 3.5,
    "date": 3.0,
    "party": 4.0,
    "sport": 1.0,
    "formal": 4.5,
    "home": 1.5,
}

SEASON_ALLOWED: dict[str, list[str]] = {
    "summer": ["summer", "all-season"],
    "spring": ["spring", "all-season"],
    "autumn": ["autumn", "spring", "all-season"],
    "winter": ["winter", "all-season"],
}


OUTFIT_SLOTS = ("top", "bottom", "shoes", "accessory")
DEFAULT_STYLE = "casual"
DEFAULT_OCCASION = "casual"
MAX_CANDIDATES_PER_SLOT = 60
RANDOM_OUTFIT_SAMPLE_SIZE = 500
TOP_OUTFIT_POOL_SIZE = 150
MAX_OUTFITS_PER_CLUSTER = 5
NEUTRAL_COLOR_NAMES = {"black", "white", "grey", "beige", "navy", "khaki"}
SEASON_TAG_ALIASES = {
    "fall": "autumn",
    "autumn": "autumn",
    "all": "all-season",
    "all-season": "all-season",
}


def _clamp(value: float, lower: float = 0.0, upper: float = 1.0) -> float:
    return max(lower, min(upper, value))


def _normalized_hex(hex_color: str) -> str:
    color = (hex_color or "").strip().lstrip("#")
    if len(color) == 3:
        color = "".join(channel * 2 for channel in color)

    try:
        if len(color) != 6:
            raise ValueError("Invalid hex color length.")
        int(color, 16)
    except (TypeError, ValueError):
        return "808080"

    return color.lower()


def hex_to_hsv(hex_color: str) -> tuple[float, float, float]:
    normalized = _normalized_hex(hex_color)
    red = int(normalized[0:2], 16) / 255.0
    green = int(normalized[2:4], 16) / 255.0
    blue = int(normalized[4:6], 16) / 255.0
    hue, saturation, value = colorsys.rgb_to_hsv(red, green, blue)
    return hue * 360.0, saturation, value


def _infer_color_name(hex_color: str) -> str:
    hue, saturation, value = hex_to_hsv(hex_color)

    if saturation < 0.15:
        if value <= 0.20:
            return "black"
        if value >= 0.92:
            return "white"
        return "grey"

    if 35 <= hue <= 65 and value >= 0.72 and saturation <= 0.35:
        return "beige"
    if 55 <= hue <= 85 and value <= 0.55:
        return "khaki"
    if 200 <= hue <= 255 and value <= 0.45:
        return "navy"

    return "other"


def _is_neutral_color(hex_color: str) -> bool:
    _, saturation, _ = hex_to_hsv(hex_color)
    if saturation < 0.15:
        return True
    return _infer_color_name(hex_color) in NEUTRAL_COLOR_NAMES


def _hue_difference(hue_a: float, hue_b: float) -> float:
    diff = abs(hue_a - hue_b) % 360.0
    return min(diff, 360.0 - diff)


def _normalized_style(style_tag: str | None) -> str:
    style = (style_tag or DEFAULT_STYLE).strip().lower()
    if style not in STYLE_MATRIX:
        return DEFAULT_STYLE
    return style


def _primary_style(item: CatalogItem) -> str:
    if not item.style_tags:
        return DEFAULT_STYLE
    return _normalized_style(item.style_tags[0])


def _normalized_season_hint(season_hint: str | None) -> str:
    season = (season_hint or "spring").strip().lower()
    return SEASON_TAG_ALIASES.get(season, season if season in SEASON_ALLOWED else "spring")


def _catalog_service_season(season_hint: str) -> str:
    normalized = _normalized_season_hint(season_hint)
    if normalized == "autumn":
        return "fall"
    return normalized


def _normalized_season_tags(tags: list[str]) -> set[str]:
    normalized_tags: set[str] = set()
    for tag in tags or []:
        lowered = str(tag).strip().lower()
        normalized_tags.add(SEASON_TAG_ALIASES.get(lowered, lowered))
    return normalized_tags


def _matches_season(item: CatalogItem, season_hint: str) -> bool:
    season = _normalized_season_hint(season_hint)
    allowed_tags = set(SEASON_ALLOWED.get(season, SEASON_ALLOWED["spring"]))
    return bool(_normalized_season_tags(item.season_tags) & allowed_tags)


def season_bonus(items: list[CatalogItem], season_hint: str) -> float:
    if items and all(_matches_season(item, season_hint) for item in items):
        return 1.0
    return 0.5


def outfit_items(outfit: Outfit) -> list[CatalogItem]:
    return [outfit.top, outfit.bottom, outfit.shoes, outfit.accessory]


def color_score(items: list[CatalogItem]) -> float:
    if len(items) < 2:
        return 1.0

    pair_scores: list[float] = []
    non_neutral_count = 0
    item_color_meta: dict[str, tuple[float, bool]] = {}

    for item in items:
        hue, _, _ = hex_to_hsv(item.color_hex)
        is_neutral = _is_neutral_color(item.color_hex)
        item_color_meta[item.id] = (hue, is_neutral)
        if not is_neutral:
            non_neutral_count += 1

    for left_item, right_item in combinations(items, 2):
        left_hue, left_neutral = item_color_meta[left_item.id]
        right_hue, right_neutral = item_color_meta[right_item.id]

        if left_neutral or right_neutral:
            pair_scores.append(1.0)
            continue

        hue_diff = _hue_difference(left_hue, right_hue)
        if hue_diff <= 30:
            pair_scores.append(0.85)
        elif 150 <= hue_diff <= 180:
            pair_scores.append(0.80)
        elif 100 <= hue_diff <= 140:
            pair_scores.append(0.70)
        else:
            pair_scores.append(0.40)

    average_score = mean(pair_scores) if pair_scores else 1.0
    if non_neutral_count >= 3:
        average_score -= 0.15

    return _clamp(average_score)


def style_score(items: list[CatalogItem]) -> float:
    if len(items) < 2:
        return 1.0

    primary_styles = [_primary_style(item) for item in items]
    compatibility_scores = [
        STYLE_MATRIX[left_style][right_style]
        for left_style, right_style in combinations(primary_styles, 2)
    ]

    if not compatibility_scores:
        return 1.0

    return _clamp(min(compatibility_scores))


def formality_score(items: list[CatalogItem], occasion: str) -> float:
    if not items:
        return 0.0

    occasion_key = (occasion or DEFAULT_OCCASION).strip().lower()
    target = OCCASION_FORMALITY.get(occasion_key, OCCASION_FORMALITY[DEFAULT_OCCASION])
    formality_levels = [float(item.formality_level) for item in items]
    spread = max(formality_levels) - min(formality_levels)
    average_level = mean(formality_levels)
    distance_penalty = abs(average_level - target) * 0.2
    spread_penalty = max(0.0, (spread - 1.0) * 0.3)
    return max(0.0, 1.0 - distance_penalty - spread_penalty)


def _coerce_int(value: Any, default: int) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _item_trend_score(item: CatalogItem) -> float:
    # Catalog items in the current project do not always provide trend metadata,
    # so we fall back to mid-range defaults to keep scoring usable.
    days_since_added = max(0, _coerce_int(getattr(item, "days_since_added", 15), 15))
    popularity_rank = _coerce_int(getattr(item, "popularity_rank", 500), 500)
    popularity_rank = max(1, min(1000, popularity_rank))
    has_bestseller_badge = bool(getattr(item, "has_bestseller_badge", False))

    score = (
        0.35 * max(0.0, (30 - days_since_added) / 30)
        + 0.35 * max(0.0, (1000 - popularity_rank) / 1000)
        + 0.30 * (1.0 if has_bestseller_badge else 0.0)
    )
    return _clamp(score)


def trend_score(items: list[CatalogItem]) -> float:
    if not items:
        return 0.0
    return _clamp(mean(_item_trend_score(item) for item in items))


def _weighted_total(
    color_value: float,
    style_value: float,
    formality_value: float,
    trend_value: float,
    season_bonus_value: float,
) -> float:
    return _clamp(
        0.30 * color_value
        + 0.25 * style_value
        + 0.20 * formality_value
        + 0.15 * trend_value
        + 0.10 * season_bonus_value
    )


def total_score(outfit: Outfit, occasion: str) -> float:
    items = outfit_items(outfit)
    return _weighted_total(
        color_value=color_score(items),
        style_value=style_score(items),
        formality_value=formality_score(items, occasion),
        trend_value=trend_score(items),
        season_bonus_value=1.0,
    )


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
        profile: UserProfile,
        occasion: str,
        weather: dict,
        locked_slots: dict[str, CatalogItem] | None = None,
        n_results: int = 40,
    ) -> list[Outfit]:
        if n_results <= 0:
            return []

        locked_slots = locked_slots or {}
        season_hint = _normalized_season_hint(weather.get("season_hint", "spring"))

        candidates = self._fetch_candidates(profile, season_hint, locked_slots)
        season_filtered_candidates = self._apply_hard_season_filter(candidates, season_hint)

        if any(not season_filtered_candidates.get(slot) for slot in OUTFIT_SLOTS):
            return []

        candidate_outfits = self._sample_candidate_outfits(season_filtered_candidates, locked_slots)

        scored_outfits: list[Outfit] = []
        for outfit_candidate in candidate_outfits:
            outfit = self._score_candidate(outfit_candidate, occasion, season_hint)
            if outfit.total_score >= 0.45:
                scored_outfits.append(outfit)

        scored_outfits.sort(key=lambda outfit: outfit.total_score, reverse=True)
        top_outfits = scored_outfits[:TOP_OUTFIT_POOL_SIZE]
        return self._select_diverse_outfits(top_outfits, n_results)

    def _fetch_candidates(
        self,
        profile: UserProfile,
        season_hint: str,
        locked_slots: dict[str, CatalogItem],
    ) -> dict[str, list[CatalogItem]]:
        slot_budget = Decimal(profile.budget_max) / Decimal("4")
        excluded_colors = self._normalized_excluded_colors(profile)
        candidates: dict[str, list[CatalogItem]] = {}

        for slot in OUTFIT_SLOTS:
            if slot in locked_slots:
                candidates[slot] = [locked_slots[slot]]
                continue

            size = self._slot_size(profile, slot)

            try:
                items = self.catalog_service.get_items(
                    gender=profile.gender,
                    category=slot,
                    size=size,
                    max_price=slot_budget,
                    styles=[],
                    season=_catalog_service_season(season_hint),
                )
            except Exception:
                items = []

            filtered_items = [
                item for item in items if not self._is_excluded_item_color(item, excluded_colors)
            ]
            candidates[slot] = filtered_items[:MAX_CANDIDATES_PER_SLOT]

        return candidates

    def _apply_hard_season_filter(
        self,
        candidates: dict[str, list[CatalogItem]],
        season_hint: str,
    ) -> dict[str, list[CatalogItem]]:
        filtered_candidates: dict[str, list[CatalogItem]] = {}

        for slot, items in candidates.items():
            filtered_candidates[slot] = [
                item for item in items if _matches_season(item, season_hint)
            ]

        return filtered_candidates

    def _sample_candidate_outfits(
        self,
        candidates: dict[str, list[CatalogItem]],
        locked_slots: dict[str, CatalogItem],
    ) -> list[dict[str, CatalogItem]]:
        total_combinations = math.prod(len(candidates[slot]) for slot in OUTFIT_SLOTS)
        target_samples = min(RANDOM_OUTFIT_SAMPLE_SIZE, total_combinations)

        sampled_outfits: list[dict[str, CatalogItem]] = []
        seen_combinations: set[tuple[str, str, str, str]] = set()
        max_attempts = max(100, target_samples * 12)
        attempts = 0

        while len(sampled_outfits) < target_samples and attempts < max_attempts:
            attempts += 1
            sampled_outfit = {
                slot: locked_slots.get(slot) or self.rng.choice(candidates[slot])
                for slot in OUTFIT_SLOTS
            }
            outfit_key = tuple(sampled_outfit[slot].id for slot in OUTFIT_SLOTS)
            if outfit_key in seen_combinations:
                continue

            seen_combinations.add(outfit_key)
            sampled_outfits.append(sampled_outfit)

        return sampled_outfits

    def _score_candidate(
        self,
        outfit_candidate: dict[str, CatalogItem],
        occasion: str,
        season_hint: str,
    ) -> Outfit:
        items = [outfit_candidate[slot] for slot in OUTFIT_SLOTS]
        color_value = color_score(items)
        style_value = style_score(items)
        formality_value = formality_score(items, occasion)
        trend_value = trend_score(items)
        season_value = season_bonus(items, season_hint)
        total_value = _weighted_total(
            color_value=color_value,
            style_value=style_value,
            formality_value=formality_value,
            trend_value=trend_value,
            season_bonus_value=season_value,
        )
        total_price = sum((item.price for item in items), Decimal("0"))

        return Outfit(
            top=outfit_candidate["top"],
            bottom=outfit_candidate["bottom"],
            shoes=outfit_candidate["shoes"],
            accessory=outfit_candidate["accessory"],
            total_score=total_value,
            color_score=color_value,
            style_score=style_value,
            formality_score=formality_value,
            trend_score=trend_value,
            total_price=total_price,
        )

    def _select_diverse_outfits(
        self,
        outfits: list[Outfit],
        n_results: int,
    ) -> list[Outfit]:
        selected_outfits: list[Outfit] = []
        cluster_sizes: dict[tuple[str, str], int] = defaultdict(int)

        for outfit in outfits:
            cluster_key = (
                self._dominant_color_group(outfit),
                self._primary_outfit_style(outfit),
            )
            if cluster_sizes[cluster_key] >= MAX_OUTFITS_PER_CLUSTER:
                continue

            selected_outfits.append(outfit)
            cluster_sizes[cluster_key] += 1

            if len(selected_outfits) >= n_results:
                break

        selected_outfits.sort(key=lambda outfit: outfit.total_score, reverse=True)
        return selected_outfits[:n_results]

    def _slot_size(self, profile: UserProfile, slot: str) -> str:
        if slot == "top":
            return profile.clothing_size_top
        if slot == "bottom":
            return profile.clothing_size_bottom
        if slot == "shoes":
            return str(profile.shoe_size_eu)
        return profile.clothing_size_top

    def _normalized_excluded_colors(self, profile: UserProfile) -> set[str]:
        normalized: set[str] = set()
        for color in profile.excluded_colors or []:
            value = str(color).strip().lower()
            if not value:
                continue

            normalized.add(value)
            normalized.add(value.lstrip("#"))

        return normalized

    def _is_excluded_item_color(self, item: CatalogItem, excluded_colors: set[str]) -> bool:
        if not excluded_colors:
            return False

        normalized_hex = _normalized_hex(item.color_hex)
        inferred_name = _infer_color_name(item.color_hex)
        return bool(
            {
                normalized_hex,
                f"#{normalized_hex}",
                inferred_name,
            }
            & excluded_colors
        )

    def _dominant_color_group(self, outfit: Outfit) -> str:
        color_candidates: list[tuple[float, float, float]] = []

        for item in outfit_items(outfit):
            hue, saturation, value = hex_to_hsv(item.color_hex)
            if _is_neutral_color(item.color_hex):
                continue
            color_candidates.append((saturation, value, hue))

        if not color_candidates:
            return "neutral"

        _, _, dominant_hue = max(color_candidates, key=lambda item: (item[0], item[1]))
        if dominant_hue < 90 or dominant_hue >= 330:
            return "warm"
        return "cool"

    def _primary_outfit_style(self, outfit: Outfit) -> str:
        style_counter: Counter[str] = Counter()

        for item in outfit_items(outfit):
            style_tags = item.style_tags or [DEFAULT_STYLE]
            for style_tag in style_tags:
                style_counter[_normalized_style(style_tag)] += 1

        if not style_counter:
            return DEFAULT_STYLE

        return style_counter.most_common(1)[0][0]
