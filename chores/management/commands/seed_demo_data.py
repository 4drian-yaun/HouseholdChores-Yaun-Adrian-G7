from datetime import datetime, time, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import CustomUser
from chores.models import Assignment, Chore
from chores.services import current_week_start, sync_household
from households.models import Household, HouseholdMember

DEMO_HOUSEHOLD_NAME = "Demo Apartment 4B"

DEMO_ACCOUNTS = {
    "admin": {
        "username": "demo_admin",
        "email": "demo_admin@householdchores.test",
        "password": "DemoAdmin2026!",
        "first_name": "Alex",
        "last_name": "Rivera",
    },
    "member": {
        "username": "demo_member",
        "email": "demo_member@householdchores.test",
        "password": "DemoMember2026!",
        "first_name": "Sam",
        "last_name": "Cruz",
    },
    "newuser": {
        "username": "demo_newuser",
        "email": "demo_newuser@householdchores.test",
        "password": "DemoNewUser2026!",
        "first_name": "Taylor",
        "last_name": "Reyes",
    },
}

DEMO_CHORES = [
    ("Take out trash", "Empty kitchen and bathroom bins before Sunday evening."),
    ("Wash the dishes", "Clear the sink, wash cookware, and wipe counters dry."),
    ("Vacuum living room", "Vacuum rug, sofa cushions, and hallway floor."),
    ("Clean the bathroom", "Scrub sink, mirror, shower tiles, and mop the floor."),
]


def _get_or_create_demo_user(spec):
    user = CustomUser.objects.filter(username=spec["username"]).first()
    if user is None:
        user = CustomUser.objects.filter(email=spec["email"]).first()
    if user is None:
        return (
            CustomUser.objects.create_user(
                username=spec["username"],
                email=spec["email"],
                password=spec["password"],
                first_name=spec["first_name"],
                last_name=spec["last_name"],
            ),
            True,
        )
    return user, False


def _make_ts(week_start, day_offset, hour, minute):
    tz = timezone.get_current_timezone()
    naive = datetime.combine(week_start + timedelta(days=day_offset), time(hour, minute))
    return timezone.make_aware(naive, tz)


class Command(BaseCommand):
    help = (
        "Idempotently seed demo test accounts per role (demo_admin, demo_member, demo_newuser) "
        "and multi-week sample data in Demo Apartment 4B."
    )

    @transaction.atomic
    def handle(self, *args, **options):
        admin_user, created_admin = _get_or_create_demo_user(DEMO_ACCOUNTS["admin"])
        member_user, created_member = _get_or_create_demo_user(DEMO_ACCOUNTS["member"])
        _, created_newuser = _get_or_create_demo_user(DEMO_ACCOUNTS["newuser"])

        admin_profile = (
            HouseholdMember.objects.filter(user=admin_user, is_active=True)
            .select_related("household")
            .first()
        )
        if admin_profile is not None:
            household = admin_profile.household
        else:
            household = Household.objects.filter(name=DEMO_HOUSEHOLD_NAME).first()
            if household is None:
                household = Household.objects.create(name=DEMO_HOUSEHOLD_NAME, created_by=admin_user)
            next_order = (
                household.members.filter(is_active=True)
                .order_by("-rotation_order")
                .values_list("rotation_order", flat=True)
                .first()
                or 0
            ) + 1
            admin_profile = HouseholdMember.objects.create(
                household=household,
                user=admin_user,
                display_name=admin_user.full_name,
                role=HouseholdMember.Role.ADMIN,
                rotation_order=next_order,
                is_active=True,
            )

        def _next_rotation_order():
            highest = (
                household.members.filter(is_active=True)
                .order_by("-rotation_order")
                .values_list("rotation_order", flat=True)
                .first()
                or 0
            )
            return highest + 1

        member_profile = (
            HouseholdMember.objects.filter(user=member_user, is_active=True)
            .select_related("household")
            .first()
        )
        if member_profile is None:
            member_profile = HouseholdMember.objects.create(
                household=household,
                user=member_user,
                display_name=member_user.full_name,
                role=HouseholdMember.Role.MEMBER,
                rotation_order=_next_rotation_order(),
                is_active=True,
            )

        unlinked_profile = household.members.filter(
            user__isnull=True, is_active=True, display_name="Jamie Santos"
        ).first()
        if unlinked_profile is None:
            unlinked_profile = HouseholdMember.objects.create(
                household=household,
                user=None,
                display_name="Jamie Santos",
                role=HouseholdMember.Role.MEMBER,
                rotation_order=_next_rotation_order(),
                is_active=True,
            )

        rotation_members = [admin_profile]
        if member_profile.household_id == household.id:
            rotation_members.append(member_profile)
        rotation_members.append(unlinked_profile)

        chores = []
        for name, description in DEMO_CHORES:
            chore = Chore.objects.filter(
                household=household, name__iexact=name, is_active=True
            ).first()
            if chore is None:
                chore = Chore.objects.create(
                    household=household,
                    name=name,
                    description=description,
                    is_active=True,
                )
            chores.append(chore)

        this_week = current_week_start()
        # (week_offset_back, chore_idx): (status, day_offset, hour, minute)
        # Produces realistic 75% -> 100% -> 75% closed-week history + active current week
        schedule_outcomes = {
            (3, 0): (Assignment.Status.COMPLETED, 1, 18, 30),  # Tue
            (3, 1): (Assignment.Status.COMPLETED, 2, 20, 15),  # Wed
            (3, 2): (Assignment.Status.COMPLETED, 4, 17, 45),  # Fri
            (3, 3): (Assignment.Status.MISSED, None, None, None),
            (2, 0): (Assignment.Status.COMPLETED, 0, 19, 0),   # Mon
            (2, 1): (Assignment.Status.COMPLETED, 3, 18, 10),  # Thu
            (2, 2): (Assignment.Status.COMPLETED, 3, 21, 0),   # Thu
            (2, 3): (Assignment.Status.COMPLETED, 5, 10, 30),  # Sat
            (1, 0): (Assignment.Status.COMPLETED, 2, 19, 20),  # Wed
            (1, 1): (Assignment.Status.COMPLETED, 3, 19, 45),  # Thu
            (1, 2): (Assignment.Status.MISSED, None, None, None),
            (1, 3): (Assignment.Status.COMPLETED, 6, 16, 0),   # Sun
            (0, 0): (Assignment.Status.PENDING, None, None, None),
            (0, 1): (Assignment.Status.PENDING, None, None, None),
            (0, 2): (Assignment.Status.PENDING, None, None, None),
            (0, 3): (Assignment.Status.COMPLETED, 0, 18, 15),  # Mon
        }

        created_assignments = 0
        for weeks_ago in (3, 2, 1, 0):
            week_start = this_week - timedelta(days=7 * weeks_ago)
            step = 3 - weeks_ago  # 0, 1, 2, 3
            for chore_idx, chore in enumerate(chores):
                assignee = rotation_members[(chore_idx + step) % len(rotation_members)]
                status, day_offset, hour, minute = schedule_outcomes[(weeks_ago, chore_idx)]
                completed_at = (
                    _make_ts(week_start, day_offset, hour, minute)
                    if status == Assignment.Status.COMPLETED
                    else None
                )
                _, created = Assignment.objects.get_or_create(
                    chore=chore,
                    week_start_date=week_start,
                    defaults={
                        "member": assignee,
                        "due_date": week_start + timedelta(days=6),
                        "status": status,
                        "completed_at": completed_at,
                    },
                )
                if created:
                    created_assignments += 1

        sync_household(household)

        created_users = sum([created_admin, created_member, created_newuser])
        self.stdout.write(
            self.style.SUCCESS(
                f"Demo data ready for '{household.name}' "
                f"(new users: {created_users}, new assignments: {created_assignments})."
            )
        )
