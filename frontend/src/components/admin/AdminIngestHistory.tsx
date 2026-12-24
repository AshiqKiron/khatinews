"use client";

import { Fragment, useCallback, useEffect, useState } from "react";

import type { AdminIngestRun } from "@/lib/admin-types";
import {
  ingestRunErrorSummary,
  parseIngestRunErrorParts,
  shortenIngestErrorMessage,
} from "@/lib/ingest-run-error";

type Props = {
  initialRuns?: AdminIngestRun[];
};

function formatWhen(value: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date(value));
}

function triggerLabel(trigger: AdminIngestRun["trigger"]): string {
  if (trigger === "automatic") return "Automatic";
  if (trigger === "cli") return "CLI";
  return "Manual";
}

function statusLabel(status: AdminIngestRun["status"]): string {
  if (status === "success") return "Successful";
  if (status === "partial") return "Partial";
  return "Failed";
}

function statusClass(status: AdminIngestRun["status"]): string {
  if (status === "success") {
    return "bg-emerald-500/15 text-emerald-900 ring-1 ring-emerald-600/25 dark:bg-emerald-500/20 dark:text-emerald-100 dark:ring-emerald-400/35";
  }
  if (status === "partial") {
    return "bg-amber-500/15 text-amber-950 ring-1 ring-amber-600/25 dark:bg-amber-500/20 dark:text-amber-100 dark:ring-amber-400/35";
  }
  return "bg-red-500/15 text-red-900 ring-1 ring-red-600/25 dark:bg-red-500/20 dark:text-red-100 dark:ring-red-400/35";
}

function mergeIngestRuns(current: AdminIngestRun[], incoming: AdminIngestRun[]): AdminIngestRun[] {
  if (incoming.length === 0) return current;
  const byId = new Map<number, AdminIngestRun>();
  for (const run of [...current, ...incoming]) {
    byId.set(run.id, run);
  }
  return [...byId.values()].sort((a, b) => {
    const delta = (b.finished_at ?? "").localeCompare(a.finished_at ?? "");
    return delta !== 0 ? delta : b.id - a.id;
  });
}

function runOutcomeLine(run: AdminIngestRun): string {
  const when = formatWhen(run.finished_at);
  const how = triggerLabel(run.trigger);
  if (run.status === "failed") {
    return `${when} (${how}) — Failed.`;
  }
  if (run.status === "partial") {
    const feeds = run.sources_failed === 1 ? "1 feed failed" : `${run.sources_failed} feeds failed`;
    return `${when} (${how}) — Partial. ${feeds}, ${run.articles_created} new articles.`;
  }
  const unchanged = run.feeds_not_modified > 0 ? `, ${run.feeds_not_modified} feeds unchanged` : "";
  return `${when} (${how}) — Successful. ${run.articles_created} new articles (${run.articles_fetched} fetched${unchanged}).`;
}

function fetchSummary(runs: AdminIngestRun[]): string {
  const last = runs[0];
  if (!last) {
    return "No fetch recorded yet. Rows appear after a full pull, Fetch now on a source, or Celery beat.";
  }
  return `Last fetch: ${runOutcomeLine(last)}`;
}

export function AdminIngestHistory({ initialRuns = [] }: Props) {
  const [runs, setRuns] = useState<AdminIngestRun[]>(initialRuns);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const load = useCallback(async (attempts = 1) => {
    const tries = Math.max(1, attempts);
    let lastError: string | null = null;
    for (let attempt = 0; attempt < tries; attempt += 1) {
      if (attempt > 0) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
      try {
        const response = await fetch("/api/admin/ingest-runs", { cache: "no-store" });
        if (!response.ok) {
          if (response.status !== 404) {
            lastError = "Could not refresh ingest history.";
          }
          continue;
        }
        const data = (await response.json()) as AdminIngestRun[];
        if (!Array.isArray(data)) continue;
        setRuns((current) => mergeIngestRuns(current, data));
        setRefreshError(null);
        return;
      } catch {
        lastError = "Could not refresh ingest history.";
      }
    }
    if (lastError) setRefreshError(lastError);
  }, []);

  useEffect(() => {
    void load();
    function onRefresh() {
      void load(3);
    }
    window.addEventListener("shorup:admin-refresh", onRefresh);
    return () => window.removeEventListener("shorup:admin-refresh", onRefresh);
  }, [load]);

  useEffect(() => {
    setRuns((current) => mergeIngestRuns(current, initialRuns));
  }, [initialRuns]);

  return (
    <div className="mt-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">Recent fetches</p>
      <p className="mt-2 text-sm leading-relaxed text-zinc-200">{fetchSummary(runs)}</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
        Successful means the pull finished and every live feed responded. Partial means some feeds failed.
        Failed means the run stopped or every live feed failed. Times are Bangladesh.
      </p>
      {refreshError ? <p className="mt-2 text-sm text-amber-200">{refreshError}</p> : null}
      <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-700/80 bg-ink-950/30">
        <table className="min-w-[40rem] w-full text-left text-sm">
          <thead className="border-b border-zinc-700/80 bg-ink-900/90 text-xs font-semibold uppercase tracking-wide text-zinc-300">
            <tr>
              <th className="px-4 py-3 font-medium normal-case tracking-normal">Finished</th>
              <th className="px-4 py-3 font-medium">How</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-3 py-3 text-right font-medium">New</th>
              <th className="px-3 py-3 text-right font-medium">Fetched</th>
              <th className="px-3 py-3 text-right font-medium" title="Feeds that returned 304 Not Modified">
                304
              </th>
              <th className="px-3 py-3 text-right font-medium">Failed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-700/70 text-zinc-200">
            {runs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-zinc-400">
                  No ingest runs yet. The next automatic or manual pull will show up here.
                </td>
              </tr>
            ) : (
              runs.map((run) => (
                <Fragment key={run.id}>
                  <tr className="align-middle">
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-100">{formatWhen(run.finished_at)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-200">{triggerLabel(run.trigger)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass(run.status)}`}>
                        {statusLabel(run.status)}
                      </span>
                    </td>
                    <td className="tabular-nums px-3 py-3 text-right font-medium text-zinc-50">{run.articles_created}</td>
                    <td className="tabular-nums px-3 py-3 text-right text-zinc-200">{run.articles_fetched}</td>
                    <td className="tabular-nums px-3 py-3 text-right text-zinc-300">{run.feeds_not_modified}</td>
                    <td className="tabular-nums px-3 py-3 text-right font-medium">
                      {run.sources_failed > 0 ? (
                        <span className="text-amber-800 dark:text-amber-100">{run.sources_failed}</span>
                      ) : (
                        <span className="font-normal text-zinc-400">0</span>
                      )}
                    </td>
                  </tr>
                  {run.error ? (
                    <tr className="bg-zinc-900/35">
                      <td colSpan={7} className="border-t border-zinc-700/70 px-4 py-2.5">
                        <details className="group rounded-md border border-zinc-700/60 bg-ink-950/50 px-3 py-2">
                          <summary className="cursor-pointer list-none text-sm leading-relaxed text-zinc-100 marker:hidden [&::-webkit-details-marker]:hidden">
                            <span className="inline-flex items-start gap-2">
                              <span
                                className="mt-0.5 inline-block shrink-0 text-zinc-400 transition group-open:rotate-90"
                                aria-hidden
                              >
                                ▸
                              </span>
                              <span className="min-w-0 break-words">{ingestRunErrorSummary(run.error)}</span>
                            </span>
                          </summary>
                          <ul className="mt-2 space-y-2.5 border-l-2 border-zinc-600/80 pl-3 text-sm">
                            {parseIngestRunErrorParts(run.error).map((part, index) => (
                              <li key={`${run.id}-err-${index}`}>
                                {part.label ? (
                                  <p className="font-semibold text-zinc-100">{part.label}</p>
                                ) : null}
                                <p className="break-words leading-relaxed text-zinc-300">
                                  {shortenIngestErrorMessage(part.message)}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </details>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
