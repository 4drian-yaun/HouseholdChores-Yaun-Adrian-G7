from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q


class Household(models.Model):
    name = models.CharField(max_length=100)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="households_created",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def clean(self):
        super().clean()
        if self.name and not self.name.strip():
            raise ValidationError({"name": "A household must have a name."})

    def save(self, *args, **kwargs):
        self.name = (self.name or "").strip()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class HouseholdMember(models.Model):
    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Household Admin"
        MEMBER = "MEMBER", "Household Member"

    household = models.ForeignKey(Household, on_delete=models.CASCADE, related_name="members")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="member_profiles",
    )
    display_name = models.CharField(max_length=100)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.MEMBER)
    rotation_order = models.PositiveIntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_active", "rotation_order", "display_name"]
        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(is_active=True),
                name="unique_active_profile_per_user",
            ),
            models.UniqueConstraint(
                fields=["household", "rotation_order"],
                name="unique_rotation_order_per_household",
            ),
            models.CheckConstraint(
                condition=Q(rotation_order__isnull=True) | Q(rotation_order__gte=1),
                name="rotation_order_positive",
            ),
            models.CheckConstraint(
                condition=Q(role__in=["ADMIN", "MEMBER"]),
                name="member_role_valid",
            ),
            models.CheckConstraint(
                condition=Q(is_active=False) | ~Q(role="ADMIN") | Q(user__isnull=False),
                name="active_admin_requires_user",
            ),
        ]

    def clean(self):
        super().clean()
        if self.display_name and not self.display_name.strip():
            raise ValidationError({"display_name": "Display name is required."})
        if self.is_active and self.role == self.Role.ADMIN and self.user_id is None:
            raise ValidationError(
                {"role": "A member must have a linked user account to be a Household Admin."}
            )

    def save(self, *args, **kwargs):
        self.display_name = (self.display_name or "").strip()
        super().save(*args, **kwargs)

    @property
    def has_account(self):
        return self.user_id is not None

    def __str__(self):
        return f"{self.display_name} ({self.household})"
