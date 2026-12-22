from app.core.config import Settings
from app.core.rate_limit import limits_for_route


def test_ingest_job_status_uses_per_minute_bucket() -> None:
    limit, window = limits_for_route("/api/v1/ingest/jobs/current", "anon", "GET")
    assert window == 60
    assert limit == Settings().rate_limit_default_per_minute

    limit_post, window_post = limits_for_route("/api/v1/ingest", "anon", "POST")
    assert window_post == 3600
    assert limit_post == Settings().rate_limit_ingest_per_hour


def test_ingest_post_stays_hourly_capped() -> None:
    settings = Settings(rate_limit_ingest_per_hour=200)
    limit, window = limits_for_route("/api/v1/ingest", "auth", "POST")
    assert window == 3600
    assert limit == settings.rate_limit_ingest_per_hour