from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User

from .models import UserProfile
from .serializers import RegisterSerializer, UserProfileSerializer, UserSerializer


class RegisterView(APIView):
    def post(self, request):
        """Register a new user and return JWT tokens."""
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"data": None, "error": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        user = serializer.save()
        
        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        
        user_data = UserSerializer(user).data
        
        return Response(
            {
                "data": {
                    "user": user_data,
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
                "error": None,
            },
            status=status.HTTP_201_CREATED,
        )


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Retrieve user profile."""
        try:
            profile = request.user.profile
            serializer = UserProfileSerializer(profile)
            return Response(
                {"data": serializer.data, "error": None},
                status=status.HTTP_200_OK,
            )
        except UserProfile.DoesNotExist:
            return Response(
                {"data": None, "error": "Profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
    
    def put(self, request):
        """Update user profile."""
        try:
            profile = request.user.profile
            serializer = UserProfileSerializer(profile, data=request.data, partial=True)
            if not serializer.is_valid():
                return Response(
                    {"data": None, "error": serializer.errors},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            serializer.save()
            return Response(
                {"data": serializer.data, "error": None},
                status=status.HTTP_200_OK,
            )
        except UserProfile.DoesNotExist:
            return Response(
                {"data": None, "error": "Profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )


class OnboardingCompleteView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Mark onboarding as complete."""
        try:
            profile = request.user.profile
            profile.onboarding_complete = True
            profile.save()
            serializer = UserProfileSerializer(profile)
            return Response(
                {"data": serializer.data, "error": None},
                status=status.HTTP_200_OK,
            )
        except UserProfile.DoesNotExist:
            return Response(
                {"data": None, "error": "Profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
