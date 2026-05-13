from decimal import Decimal, InvalidOperation
import logging
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.providers.base import CatalogItem
from users.models import UserProfile
from weather.service import WeatherService

from .engine import OutfitEngine
from .models import SavedOutfit

logger = logging.getLogger(__name__)


def _to_decimal(value, default: str = "0") -> Decimal:
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return Decimal(default)


def _to_float(value, default: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _to_int(value, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _normalized_list(value) -> list:
    if isinstance(value, list):
        return value
    if value in (None, ""):
        return []
    return [value]


def _catalog_item_from_dict(item_data: dict | None, slot: str = "") -> CatalogItem | None:
    if not isinstance(item_data, dict) or not item_data:
        return None

    return CatalogItem(
        id=str(item_data.get("id", "")),
        name=str(item_data.get("name", "")),
        category=str(item_data.get("category", slot)),
        color_hex=str(item_data.get("color_hex", "#808080")),
        style_tags=[str(style) for style in _normalized_list(item_data.get("style_tags"))],
        price=_to_decimal(item_data.get("price", 0)),
        image_url=str(item_data.get("image_url", "")),
        formality_level=_to_int(item_data.get("formality_level", 3), 3),
        season_tags=[str(tag) for tag in _normalized_list(item_data.get("season_tags"))],
        source=str(item_data.get("source", "mock")),
        brand=str(item_data.get("brand", "Unknown")),
    )


def _serialize_catalog_item(item: CatalogItem | None) -> dict:
    if item is None:
        return {
            "id": "",
            "name": "",
            "category": "",
            "color_hex": "",
            "style_tags": [],
            "price": 0.0,
            "image_url": "",
            "formality_level": 0,
            "season_tags": [],
            "source": "",
            "brand": "",
        }

    return {
        "id": item.id,
        "name": item.name,
        "category": item.category,
        "color_hex": item.color_hex,
        "style_tags": item.style_tags,
        "price": float(item.price),
        "image_url": item.image_url,
        "formality_level": item.formality_level,
        "season_tags": item.season_tags,
        "source": item.source,
        "brand": item.brand,
    }


def _serialize_generated_outfit(outfit: dict) -> dict:
    return {
        "top": _serialize_catalog_item(outfit.get("top")),
        "bottom": _serialize_catalog_item(outfit.get("bottom")),
        "shoes": _serialize_catalog_item(outfit.get("shoes")),
        "accessory": _serialize_catalog_item(outfit.get("accessory")),
        "occasion": outfit.get("occasion", "casual"),
        "total_score": outfit.get("total_score", 0.0),
        "color_score": outfit.get("color_score", 0.0),
        "style_score": outfit.get("style_score", 0.0),
        "formality_score": outfit.get("formality_score", 0.0),
        "trend_score": outfit.get("trend_score", 0.0),
        "occasion_score": outfit.get("occasion_score", 0.0),
        "total_price": float(outfit.get("total_price", Decimal("0"))),
    }


def _serialize_saved_outfit(saved_outfit: SavedOutfit) -> dict:
    return {
        "id": saved_outfit.id,
        "top": {
            "id": saved_outfit.top_id,
            "name": saved_outfit.top_name,
            "image_url": saved_outfit.top_image_url,
            "price": float(saved_outfit.top_price),
        },
        "bottom": {
            "id": saved_outfit.bottom_id,
            "name": saved_outfit.bottom_name,
            "image_url": saved_outfit.bottom_image_url,
            "price": float(saved_outfit.bottom_price),
        },
        "shoes": {
            "id": saved_outfit.shoes_id,
            "name": saved_outfit.shoes_name,
            "image_url": saved_outfit.shoes_image_url,
            "price": float(saved_outfit.shoes_price),
        },
        "accessory": {
            "id": saved_outfit.accessory_id,
            "name": saved_outfit.accessory_name,
            "image_url": saved_outfit.accessory_image_url,
            "price": float(saved_outfit.accessory_price),
        },
        "total_score": saved_outfit.total_score,
        "occasion": saved_outfit.occasion,
        "liked": saved_outfit.liked,
        "total_price": float(saved_outfit.total_price),
        "created_at": saved_outfit.created_at.isoformat(),
    }


class GenerateOutfitsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            profile = request.user.profile
        except UserProfile.DoesNotExist:
            return Response(
                {"data": None, "error": "Profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        occasion = str(request.data.get("occasion", "casual")).strip().lower() or "casual"
        locked_slots_data = request.data.get("locked_slots", {}) or {}
        if not isinstance(locked_slots_data, dict):
            return Response(
                {"data": None, "error": "locked_slots must be an object."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        locked_slots = {}

        for slot, item_data in locked_slots_data.items():
            item = _catalog_item_from_dict(item_data, slot=slot)
            if item is not None:
                locked_slots[slot] = item

        try:
            weather = WeatherService().get_weather(profile.city)
            logger.info(
                "outfit_generation_request",
                extra={
                    "event": "outfit_generation_request",
                    "user_id": request.user.id,
                    "occasion": occasion,
                    "city": profile.city,
                    "gender": profile.gender,
                    "budget_max": str(profile.budget_max),
                    "preferred_styles": list(profile.preferred_styles or []),
                    "locked_slots": list(locked_slots.keys()),
                },
            )
            engine = OutfitEngine()
            outfits = engine.generate(profile, occasion, weather, locked_slots)
        except ValueError as error:
            return Response(
                {"data": None, "error": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception as error:
            return Response(
                {"data": None, "error": str(error)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        serialized_outfits = [_serialize_generated_outfit(outfit) for outfit in outfits[:50]]
        if not serialized_outfits:
            logger.info(
                "outfit_generation_empty",
                extra={
                    "event": "outfit_generation_empty",
                    "user_id": request.user.id,
                    "occasion": occasion,
                    "city": profile.city,
                    "gender": profile.gender,
                    "budget_max": str(profile.budget_max),
                    "preferred_styles": list(profile.preferred_styles or []),
                    "season_hint": weather.get("season_hint"),
                    "max_temp": weather.get("max_temp"),
                    "is_rainy": weather.get("is_rainy"),
                    "generation_debug": getattr(engine, "last_generation_debug", {}),
                },
            )
        return Response(
            {
                "data": {
                    "outfits": serialized_outfits,
                    "count": len(serialized_outfits),
                    "occasion": occasion,
                    "weather": weather,
                    "debug": (
                        getattr(engine, "last_generation_debug", {})
                        if not serialized_outfits
                        else {}
                    ),
                },
                "error": None,
            },
            status=status.HTTP_200_OK,
        )


class SaveOutfitView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        outfit_data = request.data.get("outfit") or {}
        if not isinstance(outfit_data, dict):
            return Response(
                {"data": None, "error": "outfit must be an object."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        top_data = outfit_data.get("top")
        bottom_data = outfit_data.get("bottom")
        shoes_data = outfit_data.get("shoes")

        if not top_data or not bottom_data or not shoes_data:
            return Response(
                {"data": None, "error": "Top, bottom, and shoes are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        accessory_data = outfit_data.get("accessory") or {}
        saved_outfit = SavedOutfit.objects.create(
            user=request.user,
            top_id=str(top_data.get("id", "")),
            top_name=str(top_data.get("name", "")),
            top_image_url=str(top_data.get("image_url", "")),
            top_price=_to_decimal(top_data.get("price", 0)),
            bottom_id=str(bottom_data.get("id", "")),
            bottom_name=str(bottom_data.get("name", "")),
            bottom_image_url=str(bottom_data.get("image_url", "")),
            bottom_price=_to_decimal(bottom_data.get("price", 0)),
            shoes_id=str(shoes_data.get("id", "")),
            shoes_name=str(shoes_data.get("name", "")),
            shoes_image_url=str(shoes_data.get("image_url", "")),
            shoes_price=_to_decimal(shoes_data.get("price", 0)),
            accessory_id=str(accessory_data.get("id", "")),
            accessory_name=str(accessory_data.get("name", "")),
            accessory_image_url=str(accessory_data.get("image_url", "")),
            accessory_price=_to_decimal(accessory_data.get("price", 0)),
            total_score=_to_float(request.data.get("total_score", 0.0), 0.0),
            occasion=str(request.data.get("occasion", "casual")),
        )

        return Response(
            {"data": {"id": saved_outfit.id, "saved": True}, "error": None},
            status=status.HTTP_201_CREATED,
        )


class SavedOutfitsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        outfits = SavedOutfit.objects.filter(user=request.user).order_by("-created_at")
        serialized_outfits = [_serialize_saved_outfit(outfit) for outfit in outfits]
        return Response(
            {
                "data": {
                    "outfits": serialized_outfits,
                    "count": len(serialized_outfits),
                },
                "error": None,
            },
            status=status.HTTP_200_OK,
        )


class LikeOutfitView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, outfit_id: int):
        saved_outfit = SavedOutfit.objects.filter(
            id=outfit_id,
            user=request.user,
        ).first()
        if saved_outfit is None:
            return Response(
                {"data": None, "error": "Saved outfit not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        saved_outfit.liked = not saved_outfit.liked
        saved_outfit.save(update_fields=["liked"])

        return Response(
            {
                "data": {
                    "id": saved_outfit.id,
                    "liked": saved_outfit.liked,
                },
                "error": None,
            },
            status=status.HTTP_200_OK,
        )
