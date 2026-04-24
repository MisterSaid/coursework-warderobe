from django.db import models
from django.contrib.auth.models import User


class UserProfile(models.Model):
    GENDER_CHOICES = [
        ("male", "Male"),
        ("female", "Female"),
        ("unisex", "Unisex"),
    ]
    
    SIZE_CHOICES = [
        ("XS", "XS"),
        ("S", "S"),
        ("M", "M"),
        ("L", "L"),
        ("XL", "XL"),
        ("XXL", "XXL"),
    ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, default="unisex")
    height_cm = models.PositiveSmallIntegerField(default=170)
    weight_kg = models.PositiveSmallIntegerField(default=70)
    clothing_size_top = models.CharField(max_length=5, choices=SIZE_CHOICES, default="M")
    clothing_size_bottom = models.CharField(max_length=5, choices=SIZE_CHOICES, default="M")
    shoe_size_eu = models.PositiveSmallIntegerField(default=42)
    preferred_styles = models.JSONField(default=list)
    preferred_colors = models.JSONField(default=list)
    excluded_colors = models.JSONField(default=list)
    budget_max = models.DecimalField(max_digits=10, decimal_places=2, default=10000)
    city = models.CharField(max_length=100, default="Moscow")
    onboarding_complete = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Profile of {self.user.username}"
    
    class Meta:
        ordering = ["-created_at"]
