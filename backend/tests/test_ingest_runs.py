from app.services.ingest_runs import (
    classify_ingest_run,
    ingest_abort_error_note,
    ingest_failure_note,
    ingest_has_partial_progress,
    normalize_ingest_trigger,
)
from app.services.rss_ingestion import IngestResult, IngestSourceOutcomeRow


def _row(name: str, status: str, error: str | None = None) -> IngestSourceOutcomeRow:
    return IngestSourceOutcomeRow(source_id=1, name=name, status=status, error=error)


def test_classify_success_when_feeds_respond() -> None:
    result = IngestResult(
        source_outcomes=[_row("Prothom Alo", "success"), _row("Jugantor", "skipped")],
        articles_created=4,
    )
    assert classify_ingest_run(result) == "success"
    assert ingest_failure_note(result) is None


def test_classify_partial_when_some_feeds_fail() -> None:
    result = IngestResult(
        source_outcomes=[
            _row("Prothom Alo", "success"),
            _row("The Daily Star", "failed", "HTTP 403"),
        ],
        errors=["The Daily Star: HTTP 403"],
    )
    assert classify_ingest_run(result) == "partial"
    note = ingest_failure_note(result)
    assert note is not None
    assert "The Daily Star" in note
    assert "403" in note


def test_classify_failed_when_every_live_feed_fails() -> None:
    result = IngestResult(
        source_outcomes=[
            _row("Prothom Alo", "failed", "timeout"),
            _row("File desk", "skipped"),
        ]
    )
    assert classify_ingest_run(result) == "failed"


def test_unknown_trigger_is_manual() -> None:
    assert normalize_ingest_trigger("automatic") == "automatic"
    assert normalize_ingest_trigger("nope") == "manual"


def test_ingest_has_partial_progress() -> None:
    assert ingest_has_partial_progress(None) is False
    assert ingest_has_partial_progress(IngestResult()) is False
    assert ingest_has_partial_progress(IngestResult(sources_processed=2, articles_created=5)) is True


def test_ingest_abort_error_note_without_progress() -> None:
    note = ingest_abort_error_note(RuntimeError("greenlet_spawn has not been called"), None)
    assert note == "greenlet_spawn has not been called"


def test_ingest_abort_error_note_with_progress() -> None:
    result = IngestResult(
        sources_processed=3,
        articles_created=42,
        source_outcomes=[_row("Prothom Alo", "success"), _row("Desk", "failed", "timeout")],
    )
    note = ingest_abort_error_note(RuntimeError("run aborted"), result)
    assert "run aborted" in note
    assert "3 source(s)" in note
    assert "42 article(s) created" in note
    assert "Desk" in note
