import re

from django.core.exceptions import ValidationError

PHONE_ALLOWED_RE = re.compile(r"^[0-9+\-\s()]+$")


def validate_contact_number(value):
    cleaned = (value or "").strip()
    if not cleaned:
        return
    if not PHONE_ALLOWED_RE.match(cleaned):
        raise ValidationError(
            "Contact number may only contain digits, spaces, parentheses, plus (+), and hyphens (-)."
        )
    digits = re.sub(r"\D", "", cleaned)
    if len(digits) < 7 or len(digits) > 15:
        raise ValidationError("Contact number must contain between 7 and 15 digits.")
