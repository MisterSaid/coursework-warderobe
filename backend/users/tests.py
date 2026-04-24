from django.test import TestCase
from django.contrib.auth.models import User

from users.models import UserProfile


class UserSignalsTests(TestCase):
    def test_profile_is_created_with_user(self):
        user = User.objects.create_user(
            username="signal_user",
            email="signal@example.com",
            password="StrongPass123!",
        )
        self.assertTrue(UserProfile.objects.filter(user=user).exists())
