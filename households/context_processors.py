from datetime import timedelta

from django.utils import timezone

from .models import HouseholdMember
from .utils import get_membership


def membership(request):
    if hasattr(request, "user") and request.user.is_authenticated:
        member = (
            request.membership
            if hasattr(request, "membership")
            else get_membership(request.user)
        )
        is_admin = member is not None and member.role == HouseholdMember.Role.ADMIN
        nav_metrics = None
        if member is not None:
            from chores.models import Assignment
            from chores.services import current_week_start

            household = member.household
            week = current_week_start()
            week_end = week + timedelta(days=6)
            today = timezone.localdate()
            week_qs = Assignment.objects.filter(
                chore__household=household,
                week_start_date=week,
                member__is_active=True,
            )
            total_count = week_qs.count()
            done_count = week_qs.filter(status=Assignment.Status.COMPLETED).count()
            pending_count = week_qs.filter(status=Assignment.Status.PENDING).count()
            my_pending_count = week_qs.filter(
                member=member, status=Assignment.Status.PENDING
            ).count()
            nav_metrics = {
                "total_count": total_count,
                "done_count": done_count,
                "pending_count": pending_count,
                "my_pending_count": my_pending_count,
                "week_percent": round(done_count * 100 / total_count) if total_count else 0,
                "days_left": max((week_end - today).days, 0),
                "member_count": household.members.filter(is_active=True).count(),
                "chore_count": household.chores.filter(is_active=True).count(),
            }
        return {
            "membership": member,
            "is_household_admin": is_admin,
            "nav_metrics": nav_metrics,
        }
    return {
        "membership": None,
        "is_household_admin": False,
        "nav_metrics": None,
    }
