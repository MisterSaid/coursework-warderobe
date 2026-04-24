from decimal import Decimal

from django.contrib.auth.models import User
from django.db import models


class SavedOutfit(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="saved_outfits",
    )
    top_id = models.CharField(max_length=255)
    top_name = models.CharField(max_length=255)
    top_image_url = models.URLField()
    top_price = models.DecimalField(max_digits=10, decimal_places=2)
    bottom_id = models.CharField(max_length=255)
    bottom_name = models.CharField(max_length=255)
    bottom_image_url = models.URLField()
    bottom_price = models.DecimalField(max_digits=10, decimal_places=2)
    shoes_id = models.CharField(max_length=255)
    shoes_name = models.CharField(max_length=255)
    shoes_image_url = models.URLField()
    shoes_price = models.DecimalField(max_digits=10, decimal_places=2)
    accessory_id = models.CharField(max_length=255, blank=True, default="")
    accessory_name = models.CharField(max_length=255, blank=True, default="")
    accessory_image_url = models.URLField(blank=True, default="")
    accessory_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_score = models.FloatField(default=0.0)
    occasion = models.CharField(max_length=50, default="casual")
    liked = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def total_price(self) -> Decimal:
        return (
            self.top_price
            + self.bottom_price
            + self.shoes_price
            + self.accessory_price
        )
