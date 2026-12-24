#!/usr/bin/env python3
import asyncio
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.database import SessionLocal
from app.models.cluster import Cluster
from app.services.rss_ingestion import (
    CLUSTER_LOOKBACK_HOURS,
    _MERGE_CLUSTER_CAP,
    _cluster_recent_clause,
    match_index_from_clusters,
    merge_cross_language_clusters,
    normalize_article_title,
)


async def main() -> None:
    since = datetime.now(timezone.utc) - timedelta(hours=CLUSTER_LOOKBACK_HOURS)
    t0 = time.perf_counter()
    async with SessionLocal() as session:
        t1 = time.perf_counter()
        rows = (
            await session.execute(
                select(Cluster)
                .options(selectinload(Cluster.articles))
                .where(_cluster_recent_clause(since))
                .order_by(Cluster.last_article_at.desc().nulls_last(), Cluster.created_at.desc())
                .limit(_MERGE_CLUSTER_CAP)
            )
        ).scalars().unique().all()
        clusters = list(rows)
        t2 = time.perf_counter()
        print(f"load {len(clusters)} clusters: {t2 - t1:.1f}s")
        index = match_index_from_clusters(clusters)
        t3 = time.perf_counter()
        print(f"index build: {t3 - t2:.1f}s")
        comparisons = 0
        for cluster in clusters:
            for title in [cluster.title, *[a.title for a in cluster.articles]]:
                clean = normalize_article_title(title)
                if clean:
                    index.match_id(clean)
                    comparisons += 1
        t4 = time.perf_counter()
        print(f"match_id x{comparisons}: {t4 - t3:.1f}s")
        await merge_cross_language_clusters(session, since)
        t5 = time.perf_counter()
        print(f"full merge fn: {t5 - t4:.1f}s (total {t5 - t0:.1f}s)")
        await session.rollback()


if __name__ == "__main__":
    asyncio.run(main())