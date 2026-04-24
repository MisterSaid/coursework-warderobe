from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response

from .service import WeatherService


class WeatherView(APIView):
    """GET /api/weather/?city=Moscow — fetch weather for a city."""
    
    def get(self, request):
        """Fetch weather information for a city."""
        try:
            city = request.query_params.get("city", "").strip()
            
            if not city:
                return Response(
                    {
                        "data": None,
                        "error": "City parameter is required.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            
            service = WeatherService()
            weather_data = service.get_weather(city)
            
            return Response(
                {
                    "data": weather_data,
                    "error": None,
                },
                status=status.HTTP_200_OK,
            )
        
        except ValueError as e:
            return Response(
                {
                    "data": None,
                    "error": str(e),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        except Exception as e:
            return Response(
                {
                    "data": None,
                    "error": "Weather service unavailable.",
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

