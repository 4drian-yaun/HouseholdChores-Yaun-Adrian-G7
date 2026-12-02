from django.contrib.auth.models import AbstractUser
from django.db import models

from .validators import validate_contact_number


class CustomUser(AbstractUser):
    email = models.EmailField("email address", unique=True)
    contact_number = models.CharField(
        max_length=20, blank=True, validators=[validate_contact_number]
    )

    REQUIRED_FIELDS = ["email"]

    @property
    def full_name(self):
        return self.get_full_name() or self.username

    def save(self, *args, **kwargs):
        self.email = self.email.strip().lower()
        self.first_name = (self.first_name or "").strip()
        self.last_name = (self.last_name or "").strip()
        self.contact_number = (self.contact_number or "").strip()
        super().save(*args, **kwargs)
