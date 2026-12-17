"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type WorkflowRunSummaryOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

function statusTone(
  status: string,
  conclusion: string | null
): "emerald" | "rose" | "amber" | "sky" | "neutral" {
  if (status !== "completed") return "sky";
  if (conclusion === "success") return "emerald";
  if (conclusion === "failure" || conclusion === "timed_out") return "rose";
  if (conclusion === "cancelled") return "amber";
  return "neutral";
}

function StatusIcon({
  status,
  conclusion,
}: {
  status: string;
  conclusion: string | null;
}) {
  if (status !== "completed") {
    return <Clock className="h-4 w-4 text-sky-400 animate-pulse shrink-0" />;
  }
  if (conclusion === "success") {
    return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />;
  }
  return <XCircle className="h-4 w-4 text-rose-400 shrink-0" />;
}

export default function WorkflowRunsPage() {
  const { activeWorkspace, getToken } = useAuth();
  const [runs, setRuns] = useState<WorkflowRunSummaryOut[]>([]);
  const [filter, setFilter] = useState<"" | "failure" | "success">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const list = await api.listRuns(token, activeWorkspace.id, {
        conclusion: filter || undefined,
      });
      setRuns(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load workflow runs."
      );
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, filter, getToken]);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Workflow Runs
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Live GitHub Actions executions detected for monitored repositories.
          </p>
        </div>

        <Button variant="outline" onClick={loadRuns} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(["", "failure", "success"] as const).map((val) => (
              <Button
                key={val || "all"}
                size="sm"
                variant={filter === val ? "secondary" : "ghost"}
                onClick={() => setFilter(val)}
              >
                {val === "" ? "All" : val === "failure" ? "Failed" : "Passed"}
              </Button>
            ))}
          </div>
          <Badge>{runs.length} runs</Badge>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              Loading workflow runs...
            </p>
          ) : runs.length === 0 ? (
            <div className="py-12 text-center space-y-2.5">
              <Activity className="h-8 w-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-medium text-zinc-300">
                No workflow runs recorded yet
              </p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Push a commit or trigger a workflow on one of your monitored
                repositories to see it appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {runs.map((run) => (
                <div
                  key={run.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <StatusIcon
                        status={run.status}
                        conclusion={run.conclusion}
                      />
                      <Link
                        href={`/runs/${run.id}`}
                        className="text-sm font-medium text-zinc-100 hover:text-emerald-300 transition-colors truncate"
                      >
                        {run.workflow_name} #{run.run_number}
                      </Link>
                      <Badge
                        tone={statusTone(run.status, run.conclusion)}
                        className="capitalize"
                      >
                        {run.conclusion || run.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                      <span className="text-zinc-300">
                        {run.repository_full_name}
                      </span>
                      {run.head_branch && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                          <GitBranch className="h-3 w-3" />
                          {run.head_branch}
                        </span>
                      )}
                      {run.commit_message && (
                        <span className="truncate max-w-md">
                          {run.commit_message}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/runs/${run.id}`}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 transition-colors"
                    >
                      Inspect Jobs
                    </Link>
                    {run.html_url && (
                      <a
                        href={run.html_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                        title="Open on GitHub"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
