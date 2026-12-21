from unittest.mock import patch

from app.services.ingest_schedule import (
    api_inline_ingest_scheduler_active,
    celery_ingest_scheduler_active,
    ingest_scheduler_active,
    ingest_scheduler_driver,
)


def test_celery_scheduler_requires_redis() -> None:
    with patch("app.services.ingest_schedule.settings") as mock_settings:
        mock_settings.ingest_scheduler_enabled = True
        mock_settings.redis_url = "redis://localhost:6379/0"
        mock_settings.expose_openapi = True
        assert celery_ingest_scheduler_active() is True
        assert api_inline_ingest_scheduler_active() is False
        assert ingest_scheduler_driver() == "celery_beat"


def test_api_inline_scheduler_when_no_redis_in_development() -> None:
    with patch("app.services.ingest_schedule.settings") as mock_settings:
        mock_settings.ingest_scheduler_enabled = True
        mock_settings.redis_url = None
        mock_settings.sentry_environment = "development"
        mock_settings.database_target.is_local = False
        mock_settings.api_expose_docs = None
        mock_settings.expose_openapi = True
        assert celery_ingest_scheduler_active() is False
        assert api_inline_ingest_scheduler_active() is True
        assert ingest_scheduler_active() is True
        assert ingest_scheduler_driver() == "api_process"


def test_scheduler_off_when_disabled() -> None:
    with patch("app.services.ingest_schedule.settings") as mock_settings:
        mock_settings.ingest_scheduler_enabled = False
        mock_settings.redis_url = None
        mock_settings.expose_openapi = True
        assert ingest_scheduler_active() is False
        assert ingest_scheduler_driver() == "off"


def test_no_inline_scheduler_in_production_without_redis() -> None:
    with patch("app.services.ingest_schedule.settings") as mock_settings:
        mock_settings.ingest_scheduler_enabled = True
        mock_settings.redis_url = None
        mock_settings.sentry_environment = "production"
        mock_settings.database_target.is_local = False
        mock_settings.api_expose_docs = None
        mock_settings.expose_openapi = False
        assert api_inline_ingest_scheduler_active() is False
        assert ingest_scheduler_driver() == "off"