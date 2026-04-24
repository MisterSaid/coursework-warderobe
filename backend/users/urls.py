from django.urls import path
from .views import RegisterView, ProfileView, OnboardingCompleteView

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("profile/", ProfileView.as_view(), name="profile"),
    path("profile/complete/", OnboardingCompleteView.as_view(), name="onboarding_complete"),
]