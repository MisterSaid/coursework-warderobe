import requests
from datetime import datetime
from decimal import Decimal
from django.core.cache import cache
from typing import Tuple, Dict


class WeatherService:
    """Service for fetching weather data from Open-Meteo API."""
    
    GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search"
    FORECAST_API = "https://api.open-meteo.com/v1/forecast"
    REQUEST_TIMEOUT = 5
    CACHE_TTL = 10800  # 3 hours
    
    def geocode(self, city: str) -> Tuple[float, float]:
        """
        Geocode a city name to (latitude, longitude).
        
        Args:
            city: City name (e.g., "Moscow")
            
        Returns:
            Tuple of (latitude, longitude)
            
        Raises:
            ValueError: If city not found
        """
        try:
            params = {
                "name": city,
                "count": 1,
                "language": "en",
            }
            response = requests.get(
                self.GEOCODING_API,
                params=params,
                timeout=self.REQUEST_TIMEOUT,
            )
            response.raise_for_status()
            
            data = response.json()
            results = data.get("results", [])
            
            if not results:
                raise ValueError(f"City '{city}' not found")
            
            result = results[0]
            latitude = result.get("latitude")
            longitude = result.get("longitude")
            
            if latitude is None or longitude is None:
                raise ValueError(f"Invalid geocoding result for '{city}'")
            
            return float(latitude), float(longitude)
        
        except requests.RequestException:
            raise ValueError(f"Geocoding service unavailable for '{city}'")
    
    def get_weather(self, city: str) -> Dict:
        """
        Get weather information for a city.
        
        Args:
            city: City name
            
        Returns:
            Dict with keys: min_temp, max_temp, is_rainy, season_hint, city
        """
        # Try cache first
        cache_key = f"weather:{city.lower()}"
        cached = cache.get(cache_key)
        if cached:
            return cached
        
        try:
            # Get coordinates
            latitude, longitude = self.geocode(city)
            
            # Fetch weather forecast
            params = {
                "latitude": latitude,
                "longitude": longitude,
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
                "timezone": "auto",
                "forecast_days": 1,
            }
            
            response = requests.get(
                self.FORECAST_API,
                params=params,
                timeout=self.REQUEST_TIMEOUT,
            )
            response.raise_for_status()
            
            data = response.json()
            daily = data.get("daily", {})
            
            # Extract today's data
            temps_max = daily.get("temperature_2m_max", [])
            temps_min = daily.get("temperature_2m_min", [])
            precipitation = daily.get("precipitation_sum", [])
            
            if not temps_max or not temps_min:
                raise ValueError("Invalid weather data")
            
            max_temp = float(temps_max[0])
            min_temp = float(temps_min[0])
            precipitation_sum = float(precipitation[0]) if precipitation else 0
            
            # Compute season hint
            season_hint = self._compute_season_hint(max_temp)
            
            # Check if rainy
            is_rainy = precipitation_sum > 1.0
            
            result = {
                "min_temp": round(min_temp, 1),
                "max_temp": round(max_temp, 1),
                "is_rainy": is_rainy,
                "season_hint": season_hint,
                "city": city,
            }
            
            # Cache the result
            try:
                cache.set(cache_key, result, self.CACHE_TTL)
            except Exception:
                # Gracefully skip cache if Redis unavailable
                pass
            
            return result
        
        except ValueError:
            # City not found or invalid data
            raise
        except Exception:
            # API unreachable — return fallback
            return {
                "min_temp": None,
                "max_temp": None,
                "is_rainy": False,
                "season_hint": "spring",
                "city": city,
            }
    
    def _compute_season_hint(self, max_temp: float) -> str:
        """
        Compute season hint based on temperature and current month.
        
        Args:
            max_temp: Maximum temperature in Celsius
            
        Returns:
            Season hint: "spring", "summer", "autumn", or "winter"
        """
        month = datetime.now().month
        
        if max_temp >= 20:
            return "summer"
        elif max_temp >= 10:
            # Spring (March-May) or Autumn (September-November)
            if month in [3, 4, 5]:
                return "spring"
            elif month in [9, 10, 11]:
                return "autumn"
            else:
                return "spring"
        elif max_temp >= 0:
            # Early spring (Feb-March) or Late autumn (Oct-Nov)
            if month in [2, 3]:
                return "spring"
            elif month in [10, 11]:
                return "autumn"
            else:
                return "spring"
        else:
            return "winter"
