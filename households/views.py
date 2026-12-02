from django.contrib import messages
from django.contrib.auth.mixins import LoginRequiredMixin
from django.db import IntegrityError
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect
from django.urls import reverse_lazy
from django.views import View
from django.views.generic import FormView, TemplateView

from .forms import HouseholdForm, MemberForm
from .mixins import HouseholdContextMixin
from .models import HouseholdMember
from .services import (
    MemberError,
    add_member,
    create_household,
    leave_household,
    move_member,
    remove_member,
    update_member,
)
from .utils import get_membership


class CreateHouseholdView(LoginRequiredMixin, View):
    http_method_names = ["post"]

    def post(self, request):
        if get_membership(request.user) is not None:
            messages.error(request, "You already belong to a household.")
            return redirect("dashboard")
        form = HouseholdForm(request.POST)
        if not form.is_valid():
            error_msg = next(iter(form.errors.values()))[0] if form.errors else "Please enter a valid household name."
            messages.error(request, error_msg)
            return redirect("dashboard")
        try:
            household = create_household(request.user, form.cleaned_data["name"])
        except IntegrityError:
            messages.error(request, "You already belong to a household.")
            return redirect("dashboard")
        messages.success(
            request, f'Household "{household.name}" created. Add your members and chores next.'
        )
        return redirect("dashboard")


class HouseholdEditView(HouseholdContextMixin, FormView):
    admin_only = True
    form_class = HouseholdForm
    template_name = "households/household_form.html"
    success_url = reverse_lazy("dashboard")

    def get_form_kwargs(self):
        kwargs = super().get_form_kwargs()
        kwargs["instance"] = self.request.household
        return kwargs

    def form_valid(self, form):
        household = form.save()
        messages.success(self.request, f'Household renamed to "{household.name}".')
        return super().form_valid(form)

    def form_invalid(self, form):
        messages.error(self.request, "Household name not saved. Please fix the errors below.")
        return super().form_invalid(form)


class LeaveHouseholdView(HouseholdContextMixin, TemplateView):
    template_name = "households/household_confirm_leave.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        membership = self.request.membership
        is_sole_admin = (
            membership.role == HouseholdMember.Role.ADMIN
            and not self.request.household.members.filter(
                is_active=True, role=HouseholdMember.Role.ADMIN
            )
            .exclude(pk=membership.pk)
            .exists()
        )
        context["is_sole_admin"] = is_sole_admin
        return context

    def post(self, request):
        household_name = request.household.name
        try:
            reassigned = leave_household(request.membership)
        except MemberError as error:
            messages.error(request, str(error))
            return redirect("household_leave")
        messages.success(request, f'You have left "{household_name}".')
        if reassigned:
            messages.info(request, f"{reassigned} pending chore(s) were handed to other members.")
        return redirect("dashboard")


class MemberListView(HouseholdContextMixin, TemplateView):
    admin_only = True
    template_name = "households/member_list.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        from chores.models import Assignment
        from chores.services import current_week_start

        household = self.request.household
        active = list(household.members.filter(is_active=True).select_related("user"))
        week = current_week_start()
        by_member = {}
        for a in (
            Assignment.objects.filter(
                chore__household=household, week_start_date=week, member__is_active=True
            )
            .select_related("chore")
            .order_by("chore__name")
        ):
            by_member.setdefault(a.member_id, []).append(a)
        for m in active:
            m.this_week_assignments = by_member.get(m.id, [])
        context["active_members"] = active
        context["last_order"] = len(active)
        return context


class MemberFormMixin(HouseholdContextMixin):
    admin_only = True
    form_class = MemberForm
    template_name = "households/member_form.html"
    success_url = reverse_lazy("member_list")
    member = None

    def get_form_kwargs(self):
        kwargs = super().get_form_kwargs()
        kwargs["household"] = self.request.household
        kwargs["member"] = self.member
        return kwargs


class MemberAddView(MemberFormMixin, FormView):
    def form_valid(self, form):
        try:
            member, moved = add_member(
                self.request.household,
                form.cleaned_data["display_name"],
                form.cleaned_data["username"],
                form.cleaned_data["role"],
            )
        except MemberError as error:
            messages.error(self.request, str(error))
            return super().form_invalid(form)
        except IntegrityError:
            messages.error(
                self.request,
                "Could not add member because that account is already linked to an active household.",
            )
            return super().form_invalid(form)
        messages.success(self.request, f"{member.display_name} was added to the household.")
        if moved:
            messages.info(
                self.request,
                f'{member.display_name} took over "{moved.chore.name}" for this week.',
            )
        return super().form_valid(form)

    def form_invalid(self, form):
        messages.error(self.request, "Member not saved. Please fix the errors below.")
        return super().form_invalid(form)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(heading="Add a member", submit_label="Add member")
        return context


class MemberEditView(MemberFormMixin, FormView):
    def get_form_kwargs(self):
        self.member = get_object_or_404(
            HouseholdMember.objects.select_related("user"),
            pk=self.kwargs["pk"],
            household=self.request.household,
            is_active=True,
        )
        return super().get_form_kwargs()

    def form_valid(self, form):
        try:
            update_member(
                self.member,
                form.cleaned_data["display_name"],
                form.cleaned_data["username"],
                form.cleaned_data["role"],
            )
        except MemberError as error:
            messages.error(self.request, str(error))
            return super().form_invalid(form)
        except IntegrityError:
            messages.error(
                self.request,
                "Could not update member because that account is already linked to another active profile.",
            )
            return super().form_invalid(form)
        messages.success(self.request, "Member updated.")
        return super().form_valid(form)

    def form_invalid(self, form):
        messages.error(self.request, "Member not saved. Please fix the errors below.")
        return super().form_invalid(form)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(heading="Edit member", submit_label="Save changes", member=self.member)
        return context


class MemberActionMixin(HouseholdContextMixin):
    admin_only = True

    def get_member(self, pk):
        return get_object_or_404(
            HouseholdMember, pk=pk, household=self.request.household, is_active=True
        )


class MemberMoveView(MemberActionMixin, View):
    http_method_names = ["post"]

    def post(self, request, pk, direction):
        member = self.get_member(pk)
        if direction not in ("up", "down"):
            raise Http404
        moved = move_member(member, direction)
        if moved:
            messages.success(request, f"Updated rotation order for {member.display_name}.")
        else:
            messages.info(request, f"{member.display_name} is already at the edge of the rotation.")
        return redirect("member_list")


class MemberRemoveView(MemberActionMixin, TemplateView):
    template_name = "households/member_confirm_remove.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        member = self.get_member(kwargs["pk"])
        is_self = member.pk == self.request.membership.pk
        is_sole_admin = (
            member.role == HouseholdMember.Role.ADMIN
            and not self.request.household.members.filter(
                is_active=True, role=HouseholdMember.Role.ADMIN
            )
            .exclude(pk=member.pk)
            .exists()
        )
        context["member"] = member
        context["is_self"] = is_self
        context["is_sole_admin"] = is_sole_admin
        return context

    def post(self, request, pk):
        member = self.get_member(pk)
        try:
            reassigned = remove_member(member, request.membership)
        except MemberError as error:
            messages.error(request, str(error))
            return redirect("member_list")
        messages.success(request, f"{member.display_name} was removed from the household.")
        if reassigned:
            messages.info(request, f"{reassigned} pending chore(s) were handed to other members.")
        return redirect("member_list")
