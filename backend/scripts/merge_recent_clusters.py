#!/usr/bin/env python3
"""Merge recent single-outlet clusters that cover the same story (post-deploy backfill)."""

from __future__ import annotations

import asyncio
import logging
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import SessionLocal
from app.services.rss_ingestion import CLUSTER_LOOKBACK_HOURS, merge_cross_language_clusters

log = logging.getLogger("merge_recent_clusters")


async def run(hours: int = CLUSTER_LOOKBACK_HOURS) -> None:
    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    log.info("Merging clusters with activity since %s …", since.isoformat())
    async with SessionLocal() as session:
        assert isinstance(session, AsyncSession)
        await merge_cross_language_clusters(session, since)
        await session.commit()
    log.info("Done.")


def main() -> None:
    logging.basicConfig(level=logging.INFO)
    asyncio.run(run())


if __name__ == "__main__":
    main()