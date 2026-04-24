from django.urls import path

from .views import (
    GenerateOutfitsView,
    LikeOutfitView,
    SavedOutfitsView,
    SaveOutfitView,
)


urlpatterns = [
    path("outfits/generate/", GenerateOutfitsView.as_view(), name="generate-outfits"),
    path("outfits/save/", SaveOutfitView.as_view(), name="save-outfit"),
    path("outfits/saved/", SavedOutfitsView.as_view(), name="saved-outfits"),
    path("outfits/<int:outfit_id>/like/", LikeOutfitView.as_view(), name="like-outfit"),
]
