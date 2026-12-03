# HouseholdChores

**Who's doing what this week?** A web-based weekly chore rotation tracker built with Django and PostgreSQL (Supabase) for roommates, families, dormitories, and shared living spaces.

- **Deployment Link (Live App):** https://householdchores-yaun-adrian-g7.onrender.com
- **GitHub Repository:** https://github.com/4drian-yaun/HouseholdChores-Yaun-Adrian-G7
- **Final SRS:** [docs/HouseholdChores-Yaun-Adrian-G7-SRS.pdf](docs/HouseholdChores-Yaun-Adrian-G7-SRS.pdf)

> **Free Hosting Note:** The live app runs on Render's free web service tier, which sleeps after 15 minutes of inactivity. The first request after idle may take ~30–50 seconds to wake up; subsequent pages load normally.

## Test Accounts (Per Role)

The deployed database includes a sample household (**Demo Apartment 4B**) with 4 active chores, 3 rotating members (including an unlinked roommate profile, *Jamie Santos*), 3 archived past weeks with completed and missed outcomes, and an active current week so every role and feature can be tested immediately.

| Role | Username | Email | Test Password | Household / Access |
| :--- | :--- | :--- | :--- | :--- |
| **Household Admin** | `demo_admin` | `demo_admin@householdchores.test` | `DemoAdmin2026!` | Demo Apartment 4B (full CRUD, reorder, complete own & unlinked chores) |
| **Household Member** | `demo_member` | `demo_member@householdchores.test` | `DemoMember2026!` | Demo Apartment 4B (view Dashboard, History, Analytics; complete own chores only) |
| **Unassigned User** | `demo_newuser` | `demo_newuser@householdchores.test` | `DemoNewUser2026!` | None (demonstrates household creation & shareable `@username` onboarding) |

## Tech Stack

- **Backend:** Python 3.13, Django 6.1.2, Gunicorn
- **Database:** Hosted PostgreSQL on Supabase (Session Pooler, `sslmode=require`), with automatic in-memory/local SQLite fallback for tests or `USE_SQLITE=True`
- **Static Files:** WhiteNoise (`CompressedStaticFilesStorage`)
- **Frontend:** Django Templates, vanilla CSS & JavaScript (zero external frontend frameworks)
- **Hosting:** Render (deployed from `main` over HTTPS)

## Features

- **Public Landing Page:** Editorial home page (`/`) with an interactive weekly chore preview; automatically redirects signed-in users to `/dashboard/`.
- **Account & Profile (F-01, F-02):** Register, log in, POST-only log out, edit profile (name, email, validated contact number), change password with live strength checklist, copyable `@username` chip, and password-confirmed self-service account deletion with safe household cleanup.
- **Household Management (F-03):** Any user can create a household and automatically become its **Household Admin**; rename or leave the household (with sole-admin protection); add, edit, reorder (`↑`/`↓`), promote/demote, and remove member profiles (with or without login accounts); live Monday rotation chain display.
- **Chore Management (F-04):** Add, edit, and retire recurring weekly chores (case-insensitive unique active names per household) with a live **Next Monday** assignee preview and dedicated Chore Detail history page.
- **Automated Weekly Rotation (F-05):** Strict Monday–Sunday cycles; every active chore shifts deterministically to the next active member each Monday (wrapping back to #1) while unfinished tasks close as `Missed`. Runs via automatic lazy catch-up plus `manage.py rotate_weekly` and GitHub Actions cloud cron.
- **Shared Workspace Dashboard (F-06):** Collapsible sidebar with mobile drawer, `Ctrl+K` quick-jump command palette, "Up next for you" focus banner, proportional progress bar, **Table & Kanban Board** views, filter tabs (*All / Assigned to me / Pending / Done*), live search, chore quick-overview modal, and **25 Light & Dark themes**.
- **Completion Tracking (F-07):** One-click **Mark done** logs an immutable server timestamp; restricted to the assigned member (or a Household Admin for unlinked roommates) during the current week only.
- **History View (F-08):** Read-only archive of closed past weeks filterable by week and member via searchable dropdowns, with Older/Newer week navigation and completed vs. missed summaries.
- **Simple Analytics (F-09):** Computed solely from closed assignment records (`COMPLETED` / `MISSED`, excluding current-week pending tasks), featuring a 4-metric KPI strip, interactive **Weekly completion trend** (Area & Bars), **Completed vs. missed** donut chart, sortable **Member workload**, **Chore reliability** (All / Missed), and a 7-day **Completion rhythm** bar chart.
- **Production Hardening:** Custom `403`, `404`, and standalone `500` error pages (`DEBUG=False`), household-scoped `get_object_or_404` IDOR protection, CSRF/POST-only mutations, PostgreSQL unique/check constraints, atomic row-locked transactions, and N+1 query prevention.

## Project Structure

```text
HouseholdChores-Yaun-Adrian-G7/
├── .github/workflows/ # Monday 00:00 PHT weekly rotation cloud cron (rotate_weekly.yml)
├── accounts/          # Custom user model, validators, auth, profile, password & account deletion
├── households/        # Household & member models, rotation order, RBAC mixins, context processor
├── chores/            # Chore & assignment models, rotation engine, history, analytics, CLI commands
├── dashboard/         # Public landing page (/) and unified weekly workspace dashboard (/dashboard/)
├── docs/              # Final SRS PDF, PD2 report PDF, and PD3 hardening report PDF
├── householdchores/   # Django settings, WSGI entry point, and root URL configuration
├── scripts/           # Linux crontab example and Windows Task Scheduler PowerShell script
├── static/            # Unified 25-theme CSS (style.css, admin_theme.css), vanilla JS (app.js), logo
├── templates/         # HTML templates across all apps, partials, and custom 403/404/500 error pages
├── build.sh           # Render production build script (pip install, collectstatic, migrate, seed_demo_data)
├── render.yaml        # Render blueprint pinned to main branch with production defaults
└── requirements.txt   # Production Python dependencies (Django, Gunicorn, WhiteNoise, psycopg)
```

## Local Setup

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py seed_demo_data
python manage.py runserver
```

### Environment Variables (`.env`)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `SECRET_KEY` | Django cryptographic secret key (never committed to Git) | `django-insecure-change-me` |
| `DEBUG` | Enable debug mode (`True` locally, `False` in production) | `False` |
| `ALLOWED_HOSTS` | Comma-separated allowed hostnames | `localhost,127.0.0.1` |
| `CSRF_TRUSTED_ORIGINS` | Comma-separated HTTPS origins (auto-includes Render domain) | *(auto-set on Render)* |
| `USE_SQLITE` | Set `True` for local SQLite development instead of PostgreSQL | `False` |
| `DB_NAME` | PostgreSQL / Supabase database name | `postgres` |
| `DB_USER` | PostgreSQL / Supabase username | `postgres` |
| `DB_PASSWORD` | PostgreSQL / Supabase password | *(empty)* |
| `DB_HOST` | Supabase Session Pooler hostname | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_SSLMODE` | SSL mode (`require` for Supabase) | `prefer` |

## Deployment Steps Followed (Render + Supabase)

1. **Provision Hosted PostgreSQL on Supabase:**
   - Created a free PostgreSQL project on [Supabase](https://supabase.com).
   - Copied the **Session Pooler** connection parameters (`DB_HOST`, `DB_PORT=5432`, `DB_NAME=postgres`, `DB_USER`, `DB_PASSWORD`) with SSL required (`DB_SSLMODE=require`).
2. **Configure Django Production Settings (`householdchores/settings.py`, `requirements.txt`, `build.sh`, `render.yaml`):**
   - Installed `gunicorn`, `whitenoise`, and `psycopg[binary]` in `requirements.txt`.
   - Defaulted `DEBUG = False`, enabled `WhiteNoiseMiddleware` with `CompressedStaticFilesStorage` and `STATIC_ROOT = BASE_DIR / "staticfiles"`, configured `CONN_MAX_AGE = 60` + `CONN_HEALTH_CHECKS = True`, enabled HTTPS proxy/cookie security (`SECURE_PROXY_SSL_HEADER`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`), and auto-registered `RENDER_EXTERNAL_HOSTNAME` in `ALLOWED_HOSTS` and `CSRF_TRUSTED_ORIGINS`.
   - Added `build.sh` to run `pip install -r requirements.txt`, `python manage.py collectstatic --no-input`, `python manage.py migrate`, and idempotent `python manage.py seed_demo_data` on every deploy.
3. **Deploy Web Service on Render (from `main` branch):**
   - Connected the public GitHub repository (`4drian-yaun/HouseholdChores-Yaun-Adrian-G7`) to a free Python Web Service on [Render](https://render.com) with **Branch** set to `main`.
   - Set **Build Command** to `bash build.sh` (or `pip install -r requirements.txt && python manage.py collectstatic --no-input && python manage.py migrate && python manage.py seed_demo_data`).
   - Set **Start Command** to `gunicorn householdchores.wsgi:application`.
   - Configured environment variables in Render Dashboard (`SECRET_KEY`, `DEBUG=False`, `USE_SQLITE=False`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT=5432`, `DB_SSLMODE=require`, `PYTHON_VERSION=3.13.2`).
4. **Verify Production Deployment over HTTPS:**
   - Confirmed public HTTPS access at `https://householdchores-yaun-adrian-g7.onrender.com` in an incognito window with static CSS/JS/SVG assets loading via WhiteNoise.
   - Verified `/this-page-does-not-exist/` renders the custom themed **404 Page not found** page (no Django debug traceback).
   - Tested login, Dashboard, Chore CRUD, Completion Tracking, History, Analytics, and RBAC guards using both `demo_admin` and `demo_member`.

## Automated Weekly Rotation (F-05 Scheduler)

Chore weeks run from **Monday to Sunday**. Opening any household page automatically catches up any elapsed weeks, and a Django management command is provided for scheduled execution:

```bash
python manage.py rotate_weekly
```

- **GitHub Actions (Cloud Cron):** `.github/workflows/rotate_weekly.yml` runs `rotate_weekly` every Monday at `00:00 Asia/Manila` (`Sunday 16:00 UTC`) using repository secrets (`SECRET_KEY`, `DB_*`).
- **Linux / Crontab:** See `scripts/crontab.example`.
- **Windows Task Scheduler:** See `scripts/rotate_weekly.ps1`.

## Running Tests

The automated test suite includes **109 Django tests** across `accounts/tests.py` (29), `households/tests.py` (22), `chores/tests.py` (56), and `chores/test_commands.py` (2). Test runs automatically use an in-memory SQLite database so no external PostgreSQL server is required.

```powershell
# Activate your virtual environment (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Run all 109 tests
python manage.py test

# Run core hardening tests with verbose output
python manage.py test chores.tests.CoreFeatureHardeningTests --verbosity=2
```
