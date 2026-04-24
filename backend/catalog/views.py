from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from decimal import Decimal

from .service import CatalogService
from .providers.base import CatalogItem


class CatalogView(APIView):
    """GET /api/catalog/ — fetch filtered catalog items."""
    
    def get(self, request):
        """Fetch catalog items based on filters."""
        try:
            # Extract query parameters
            gender = request.query_params.get("gender", "unisex")
            category = request.query_params.get("category", "top")
            size = request.query_params.get("size", "M")
            max_price = request.query_params.get("max_price", "15000")
            season = request.query_params.get("season", "all")
            styles_str = request.query_params.get("styles", "")
            
            # Parse styles list
            styles = [s.strip() for s in styles_str.split(",") if s.strip()] if styles_str else []
            
            # Validate and convert price
            try:
                max_price = Decimal(str(max_price))
            except Exception:
                max_price = Decimal("15000")
            
            # Validate parameters
            valid_genders = ["male", "female", "unisex"]
            valid_categories = ["top", "bottom", "shoes", "accessory"]
            valid_seasons = ["all", "spring", "summer", "fall", "winter"]
            valid_sizes = ["XS", "S", "M", "L", "XL", "XXL"]
            
            if gender not in valid_genders:
                gender = "unisex"
            
            if category not in valid_categories:
                category = "top"
            
            if size not in valid_sizes:
                size = "M"
            
            if season not in valid_seasons:
                season = "all"
            
            # Fetch items using service
            service = CatalogService()
            items = service.get_items(
                gender=gender,
                category=category,
                size=size,
                max_price=max_price,
                styles=styles,
                season=season,
            )
            
            # Serialize items
            items_data = [
                {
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
                for item in items
            ]
            
            return Response(
                {
                    "data": {
                        "items": items_data,
                        "count": len(items_data),
                        "filters": {
                            "gender": gender,
                            "category": category,
                            "size": size,
                            "max_price": float(max_price),
                            "season": season,
                            "styles": styles,
                        },
                    },
                    "error": None,
                },
                status=status.HTTP_200_OK,
            )
        
        except Exception as e:
            return Response(
                {
                    "data": None,
                    "error": str(e),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

