from django.db import models


class CachedCatalogItem(models.Model):
    """Stores fetched catalog items as persistent fallback."""
    
    CATEGORY_CHOICES = [
        ("top", "Top"),
        ("bottom", "Bottom"),
        ("shoes", "Shoes"),
        ("accessory", "Accessory"),
    ]
    
    GENDER_CHOICES = [
        ("male", "Male"),
        ("female", "Female"),
        ("unisex", "Unisex"),
    ]
    
    SOURCE_CHOICES = [
        ("wildberries", "Wildberries"),
        ("asos", "ASOS"),
        ("mock", "Mock"),
    ]
    
    external_id = models.CharField(max_length=255, unique=True, db_index=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, default="unisex")
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    color_hex = models.CharField(max_length=7, default="#808080")
    style_tags = models.JSONField(default=list)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image_url = models.URLField(max_length=500)
    formality_level = models.PositiveSmallIntegerField(default=3)
    season_tags = models.JSONField(default=list)
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES)
    brand = models.CharField(max_length=255, default="Unknown")
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)
    
    def __str__(self):
        return f"{self.name} ({self.source})"
    
    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["category", "gender"]),
            models.Index(fields=["category", "source"]),
            models.Index(fields=["price"]),
        ]

