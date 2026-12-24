#!/usr/bin/env python3
"""Re-infer cluster topics from article URLs and refresh political perspectives."""

from __future__ import annotations

import asyncio
import logging
import sys
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import selectinload

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.core.database import SessionLocal
from app.models.article import Article
from app.models.cluster import Cluster
from app.models.source import Source
from app.services.article_enrichment import (
    apply_topic_to_cluster,
    infer_story_topic,
    maybe_refresh_perspectives_after_topic_change_async,
    resolve_article_perspective,
)

logging.basicConfig(level=logging.INFO, format="%(message)s")
log = logging.getLogger("backfill_cluster_topics")

_BATCH = 50
_DUMMY_SOURCE = Source(name="backfill", feed_url="https://import.shorup.local/backfill")


async def _run() -> None:
    updated_topics = 0
    refreshed_politics = 0
    async with SessionLocal() as session:
        offset = 0
        while True:
            cluster_ids = (
                await session.scalars(
                    select(Cluster.id).order_by(Cluster.id).offset(offset).limit(_BATCH)
                )
            ).all()
            if not cluster_ids:
                break
            offset += _BATCH
            for cluster_id in cluster_ids:
                cluster = await session.scalar(
                    select(Cluster)
                    .where(Cluster.id == cluster_id)
                    .options(selectinload(Cluster.articles))
                )
                if cluster is None or not cluster.articles:
                    continue
                for article in cluster.articles:
                    guess = infer_story_topic(
                        title=article.title or "",
                        section=article.section,
                        tags=(),
                        feed_url=article.ingest_feed_url,
                        article_url=article.url,
                    )
                    previous = cluster.topic_id or "news"
                    if apply_topic_to_cluster(cluster, guess):
                        updated_topics += 1
                        await maybe_refresh_perspectives_after_topic_change_async(
                            session,
                            cluster,
                            previous_topic_id=previous,
                        )
                        if cluster.topic_id == "politics" and previous != "politics":
                            refreshed_politics += 1
                topic_id = cluster.topic_id or "news"
                for article in cluster.articles:
                    article.perspective = resolve_article_perspective(
                        _DUMMY_SOURCE,
                        article.title or "",
                        article.excerpt,
                        topic_id=topic_id,
                    )
                await session.commit()
    log.info("Updated cluster topics: %s", updated_topics)
    log.info("Clusters upgraded to politics (perspectives refreshed): %s", refreshed_politics)


def main() -> None:
    asyncio.run(_run())


if __name__ == "__main__":
    main()