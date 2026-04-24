from django.contrib import admin
from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ["user", "city", "onboarding_complete", "created_at"]
    list_filter = ["gender", "onboarding_complete", "city"]
    search_fields = ["user__username", "user__email", "city"]
    readonly_fields = ["created_at", "updated_at"]
