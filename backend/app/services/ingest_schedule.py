from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Literal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.app_setting import AppSetting
from app.core.rate_limit import redis_unreachable
from app.services.ingest_queue import can_enqueue_rss_ingest, enqueue_rss_ingest

logger = logging.getLogger(__name__)

INGEST_INTERVAL_MINUTES_KEY = "ingest_interval_minutes"
INGEST_LAST_SCHEDULED_AT_KEY = "ingest_last_scheduled_at"
INGEST_SCHEDULE_TICK_SECONDS = 60

ALLOWED_INGEST_INTERVAL_MINUTES: tuple[int, ...] = (15, 30, 60, 120, 360, 720, 1440)

IngestSchedulerDriver = Literal["celery_beat", "api_process", "off"]


def celery_ingest_scheduler_active() -> bool:
    return bool(settings.ingest_scheduler_enabled and settings.redis_url)


def api_inline_ingest_scheduler_active() -> bool:
    """Local `npm run dev:backend` without Redis — tick inside the API process."""
    if not settings.ingest_scheduler_enabled or settings.redis_url:
        return False
    env = settings.sentry_environment.strip().lower()
    if env in {"development", "dev", "local", "test"}:
        return True
    if settings.database_target.is_local:
        return True
    if settings.api_expose_docs is True:
        return True
    return settings.expose_openapi


def ingest_scheduler_driver() -> IngestSchedulerDriver:
    if celery_ingest_scheduler_active():
        return "celery_beat"
    if api_inline_ingest_scheduler_active():
        return "api_process"
    return "off"


def ingest_scheduler_active() -> bool:
    return ingest_scheduler_driver() != "off"


async def _get_setting(session: AsyncSession, key: str) -> str | None:
    return await session.scalar(select(AppSetting.value).where(AppSetting.key == key))


async def _set_setting(session: AsyncSession, key: str, value: str) -> None:
    row = await session.get(AppSetting, key)
    if row is None:
        session.add(AppSetting(key=key, value=value))
    else:
        row.value = value


async def get_ingest_interval_minutes(session: AsyncSession) -> int:
    raw = await _get_setting(session, INGEST_INTERVAL_MINUTES_KEY)
    if raw is None:
        return settings.ingest_interval_minutes_default
    try:
        minutes = int(raw)
    except ValueError:
        return settings.ingest_interval_minutes_default
    if minutes not in ALLOWED_INGEST_INTERVAL_MINUTES:
        return settings.ingest_interval_minutes_default
    return minutes


async def set_ingest_interval_minutes(session: AsyncSession, minutes: int) -> int:
    if minutes not in ALLOWED_INGEST_INTERVAL_MINUTES:
        raise ValueError(f"Unsupported ingest interval: {minutes}")
    await _set_setting(session, INGEST_INTERVAL_MINUTES_KEY, str(minutes))
    return minutes


async def get_ingest_last_scheduled_at(session: AsyncSession) -> datetime | None:
    raw = await _get_setting(session, INGEST_LAST_SCHEDULED_AT_KEY)
    if not raw:
        return None
    try:
        parsed = datetime.fromisoformat(raw)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


async def mark_ingest_scheduled(session: AsyncSession, when: datetime | None = None) -> None:
    moment = when or datetime.now(timezone.utc)
    await _set_setting(session, INGEST_LAST_SCHEDULED_AT_KEY, moment.isoformat())


async def run_scheduled_ingest_if_due(session: AsyncSession) -> dict[str, object]:
    if not ingest_scheduler_active():
        return {"triggered": False, "reason": "scheduler_disabled"}

    interval = await get_ingest_interval_minutes(session)
    last = await get_ingest_last_scheduled_at(session)
    now = datetime.now(timezone.utc)
    if last is not None and now - last < timedelta(minutes=interval):
        return {"triggered": False, "reason": "not_due", "interval_minutes": interval}

    await mark_ingest_scheduled(session, now)
    await session.commit()

    if can_enqueue_rss_ingest():
        try:
            task = enqueue_rss_ingest(trigger="automatic")
        except Exception as exc:
            if not redis_unreachable(exc):
                raise
        else:
            return {"triggered": True, "job_id": task.id, "interval_minutes": interval}

    from app.services.ingest_runs import record_ingest_failure, record_ingest_success
    from app.services.ops_alerts import notify_ingest_failed, notify_ingest_finished, notify_ingest_started
    from app.services.rss_ingestion import IngestResult, run_rss_ingest

    await notify_ingest_started(channel="scheduler")
    result = IngestResult()
    try:
        result = await run_rss_ingest(session, result=result)
    except Exception as exc:
        await notify_ingest_failed(exc, channel="scheduler")
        await record_ingest_failure(trigger="automatic", started_at=now, error=exc, result=result)
        raise
    await notify_ingest_finished(result, channel="scheduler")
    await record_ingest_success(trigger="automatic", started_at=now, result=result)
    return {
        "triggered": True,
        "inline": True,
        "interval_minutes": interval,
        "articles_created": result.articles_created,
    }


async def ingest_schedule_background_loop(stop: asyncio.Event) -> None:
    """Minute tick for dev API when Celery beat is not running."""
    from app.core.database import SessionLocal

    logger.info(
        "RSS ingest scheduler active in API process (driver=api_process, tick=%ss)",
        INGEST_SCHEDULE_TICK_SECONDS,
    )
    while not stop.is_set():
        try:
            async with SessionLocal() as session:
                outcome = await run_scheduled_ingest_if_due(session)
            if outcome.get("triggered"):
                logger.info("Scheduled RSS ingest triggered: %s", outcome)
        except Exception:
            logger.exception("Scheduled ingest tick failed")
        try:
            await asyncio.wait_for(stop.wait(), timeout=INGEST_SCHEDULE_TICK_SECONDS)
        except TimeoutError:
            pass
