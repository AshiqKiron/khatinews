"""Perspective, rumor, and topic signals at ingest time."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timezone
from html import unescape
from html.parser import HTMLParser
from urllib.parse import unquote, urlparse

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.article import Article
from app.models.source import Source
from app.services.spectrum_tags import (
    TOPIC_NEWS,
    TOPIC_OPINION,
    TOPIC_POLITICS,
    first_matching_topic_id,
    infer_government_perspective,
    international_outlet_names,
    is_unverified_claim_text,
    topic_labels,
)

PERSPECTIVE_VALUES = frozenset({"neutral", "establishment", "opposition", "international"})

# Overlay only — not a political stance. Keep in lockstep with spectrum_tags.json.
INTERNATIONAL_SOURCE_NAMES = international_outlet_names()

# Above news so a later article can replace a generic label.
# Politics must not replace Economy: a budget desk stays economy even if
# a later headline mentions সরকার.
_TOPIC_PRIORITY: dict[str, int] = {
    "news": 0,
    "opinion": 1,
    "world": 2,
    "entertainment": 3,
    "technology": 4,
    "health": 5,
    "education": 6,
    "energy": 7,
    "crime": 8,
    "sports": 10,
    "environment": 20,
    "economy": 30,
    "politics": 40,
}

_DO_NOT_UPGRADE: frozenset[tuple[str, str]] = frozenset({("economy", "politics")})

MAX_BODY_CHARS = 50_000


@dataclass(frozen=True)
class TopicGuess:
    topic_id: str
    category: str
    category_bn: str


@dataclass(frozen=True)
class RumorAssessment:
    is_rumor: bool
    reason: str | None


_SKIP_HTML_TAGS = frozenset(
    {"script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math"}
)


class _PlainTextExtractor(HTMLParser):
    """Drop markup and the bodies of active content. Keep visible text."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() in _SKIP_HTML_TAGS:
            self._skip_depth += 1

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() in _SKIP_HTML_TAGS and self._skip_depth:
            self._skip_depth -= 1

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0:
            self.parts.append(data)


def strip_html_to_text(html: str | None) -> str | None:
    """Plain Unicode text. Feeds often double-escape quotes as ``&amp;lsquo;``."""
    if not html:
        return None
    text = html
    for _ in range(3):
        decoded = unescape(text)
        if decoded == text:
            break
        text = decoded
    parser = _PlainTextExtractor()
    try:
        parser.feed(text)
        parser.close()
        extracted = "".join(parser.parts)
    except (ValueError, AssertionError):
        extracted = re.sub(r"(?is)<(script|style|iframe|object|embed|svg|math)[^>]*>.*?</\1>", " ", text)
        extracted = re.sub(r"<[^>]+>", " ", extracted)
    cleaned = " ".join(extracted.split())
    if not cleaned:
        return None
    return cleaned[:MAX_BODY_CHARS]


def bias_score_to_perspective(bias_score: float | None) -> str:
    """Map a −1..+1 outlet score. Coverage spectrum does not use this."""
    if bias_score is None:
        return "neutral"
    if bias_score <= -0.2:
        return "opposition"
    if bias_score >= 0.2:
        return "establishment"
    return "neutral"


def resolve_article_perspective(
    source: Source,
    title: str,
    excerpt: str | None = None,
    *,
    topic_id: str | None = None,
) -> str:
    """Score stance from this article's wording. Non-political topics stay unleaned."""
    _ = source
    if topic_id is not None and topic_id != TOPIC_POLITICS:
        return "neutral"
    return infer_government_perspective(title, excerpt)


def assess_rumor_coverage(title: str, excerpt: str | None) -> RumorAssessment:
    combined = f"{title}\n{excerpt or ''}"
    if is_unverified_claim_text(combined):
        return RumorAssessment(is_rumor=True, reason="keyword")
    return RumorAssessment(is_rumor=False, reason=None)


def _guess_for_topic_id(topic_id: str) -> TopicGuess:
    category, category_bn = topic_labels(topic_id)
    return TopicGuess(topic_id=topic_id, category=category, category_bn=category_bn)


def _match_topic(haystack: str) -> TopicGuess | None:
    topic_id = first_matching_topic_id(haystack)
    if topic_id is None:
        return None
    return _guess_for_topic_id(topic_id)


def topic_haystack_from_article_url(article_url: str | None) -> str:
    """Turn a desk URL path into keywords (e.g. crime-justice, politics, opinion)."""
    raw = (article_url or "").strip()
    if not raw:
        return ""
    try:
        path = unquote(urlparse(raw).path or "")
    except ValueError:
        return ""
    if not path or path == "/":
        return ""
    parts = [segment for segment in path.split("/") if segment.strip()]
    text = " ".join(parts).replace("-", " ").replace("_", " ")
    return " ".join(text.split())


def infer_story_topic(
    *,
    title: str,
    section: str | None,
    tags: tuple[str, ...],
    feed_url: str | None,
    article_url: str | None = None,
) -> TopicGuess:
    """A matching RSS section is final. Headline keywords run only when there is no section.

    If the section or feed URL itself is opinion, that wins so an economy column
    is not filed as a news report.
    """
    section_text = (section or "").strip()
    feed = (feed_url or "").strip()
    section_blob = " ".join(part for part in (section_text, feed) if part)
    if section_blob:
        opinion_id = first_matching_topic_id(section_blob, only=frozenset({TOPIC_OPINION}))
        if opinion_id is not None:
            return _guess_for_topic_id(opinion_id)

    url_haystack = topic_haystack_from_article_url(article_url)

    if section_text:
        from_section = _match_topic(section_text)
        if from_section is not None:
            return from_section
        meta = " ".join(part for part in (" ".join(tags), feed) if part)
        from_meta = _match_topic(meta)
        if from_meta is not None:
            return from_meta
        from_url = _match_topic(url_haystack)
        if from_url is not None:
            return from_url
        return _guess_for_topic_id(TOPIC_NEWS)

    from_url = _match_topic(url_haystack)
    if from_url is not None:
        return from_url
    meta = " ".join(part for part in (" ".join(tags), feed) if part)
    from_meta = _match_topic(meta)
    if from_meta is not None:
        return from_meta
    from_title = _match_topic(title)
    if from_title is not None:
        return from_title
    return _guess_for_topic_id(TOPIC_NEWS)


def apply_topic_to_cluster(cluster, guess: TopicGuess) -> bool:
    """Apply guess when higher priority. Returns True when `topic_id` changed."""
    if not cluster.category:
        cluster.topic_id = guess.topic_id
        cluster.category = guess.category
        cluster.category_bn = guess.category_bn
        return True
    current = cluster.topic_id or "news"
    if (current, guess.topic_id) in _DO_NOT_UPGRADE:
        return False
    if _TOPIC_PRIORITY.get(guess.topic_id, 0) > _TOPIC_PRIORITY.get(current, 0):
        cluster.topic_id = guess.topic_id
        cluster.category = guess.category
        cluster.category_bn = guess.category_bn
        return True
    return False


def _stamp_article_perspectives_for_topic(cluster, articles, *, topic_id: str) -> None:
    for article in articles:
        source = getattr(article, "source", None)
        if source is None:
            continue
        article.perspective = resolve_article_perspective(
            source,
            article.title or "",
            article.excerpt,
            topic_id=topic_id,
        )


def refresh_cluster_article_perspectives(cluster) -> None:
    """Re-score government stance when a cluster becomes political (in-memory articles only)."""
    topic_id = cluster.topic_id or TOPIC_NEWS
    articles = getattr(cluster, "articles", None) or []
    _stamp_article_perspectives_for_topic(cluster, articles, topic_id=topic_id)


async def refresh_cluster_article_perspectives_async(
    session: AsyncSession,
    cluster,
) -> None:
    """Re-score all cluster articles after a politics upgrade (no lazy loads)."""
    cluster_id = getattr(cluster, "id", None)
    if cluster_id is None:
        return
    topic_id = cluster.topic_id or TOPIC_NEWS
    articles = (
        await session.scalars(
            select(Article)
            .options(selectinload(Article.source))
            .where(Article.cluster_id == cluster_id)
        )
    ).all()
    _stamp_article_perspectives_for_topic(cluster, articles, topic_id=topic_id)


def maybe_refresh_perspectives_after_topic_change(
    cluster,
    *,
    previous_topic_id: str,
) -> None:
    new_topic = cluster.topic_id or TOPIC_NEWS
    if new_topic == TOPIC_POLITICS and previous_topic_id != TOPIC_POLITICS:
        refresh_cluster_article_perspectives(cluster)


async def maybe_refresh_perspectives_after_topic_change_async(
    session: AsyncSession,
    cluster,
    *,
    previous_topic_id: str,
) -> None:
    new_topic = cluster.topic_id or TOPIC_NEWS
    if new_topic == TOPIC_POLITICS and previous_topic_id != TOPIC_POLITICS:
        await refresh_cluster_article_perspectives_async(session, cluster)


def stamp_rumor_fields(article, assessment: RumorAssessment) -> None:
    article.is_rumor = assessment.is_rumor
    article.rumor_flag_reason = assessment.reason
    if assessment.is_rumor and article.rumor_marked_at is None:
        article.rumor_marked_at = datetime.now(timezone.utc)
