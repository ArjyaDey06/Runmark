"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  GitBranch,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type WorkflowRunSummaryOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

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

function formatTimeAgo(iso: string | null): string {
  if (!iso) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function StatusIcon({
  status,
  conclusion,
}: {
  status: string;
  conclusion: string | null;
}) {
  if (status !== "completed") {
    return <Clock className="h-4 w-4 text-[#245e8f] animate-pulse shrink-0" />;
  }
  if (conclusion === "success") {
    return <CheckCircle2 className="h-4 w-4 text-[#286646] shrink-0" />;
  }
  return <XCircle className="h-4 w-4 text-[#d95338] shrink-0" />;
}

export default function WorkflowRunsPage() {
  const { activeWorkspace, demoRevision, getToken } = useAuth();
  const [runs, setRuns] = useState<WorkflowRunSummaryOut[]>([]);
  const [filter, setFilter] = useState<"" | "failure" | "success">("");
  const [search, setSearch] = useState("");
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
  }, [activeWorkspace, demoRevision, filter, getToken]);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  const filteredRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return runs;
    return runs.filter(
      (r) =>
        r.repository_full_name.toLowerCase().includes(q) ||
        r.workflow_name.toLowerCase().includes(q) ||
        (r.head_branch && r.head_branch.toLowerCase().includes(q)) ||
        (r.commit_message && r.commit_message.toLowerCase().includes(q))
    );
  }, [runs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
            Workflow Runs
          </h1>
          <p className="mt-0.5 text-sm text-[#6b655c]">
            GitHub Actions runs across monitored repositories.
          </p>
        </div>

        <Button variant="outline" onClick={loadRuns} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#efeae1]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-[#e6e1d7] bg-[#faf8f5] p-0.5">
              {(["", "failure", "success"] as const).map((val) => (
                <button
                  key={val || "all"}
                  type="button"
                  onClick={() => setFilter(val)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === val
                      ? "bg-white text-[#181715] shadow-sm"
                      : "text-[#6b655c] hover:text-[#181715]"
                  }`}
                >
                  {val === "" ? "All" : val === "failure" ? "Failed" : "Passed"}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c8579]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter repo, branch..."
                className="h-7 pl-8 text-xs w-full"
              />
            </div>
          </div>

          <Badge>{filteredRuns.length} runs</Badge>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <p className="text-xs text-[#7a7367] py-8 text-center">
              Loading workflow runs...
            </p>
          ) : filteredRuns.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2.5">
              <Activity className="h-8 w-8 text-[#bdb6a8] mx-auto" />
              <p className="text-sm font-medium text-[#181715]">
                {search ? "No matching workflow runs" : "No workflow runs recorded yet"}
              </p>
              <p className="text-xs text-[#6b655c] max-w-md mx-auto">
                {search
                  ? "Try clearing your search filter."
                  : "Push a commit or trigger a workflow on one of your monitored repositories to see it appear here."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {filteredRuns.map((run) => (
                <div
                  key={run.id}
                  className="group px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-[#faf8f5] transition-colors"
                >
                  <Link
                    href={`/runs/${run.id}`}
                    className="flex-1 min-w-0 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusIcon
                        status={run.status}
                        conclusion={run.conclusion}
                      />
                      <span className="text-sm font-medium text-[#181715] group-hover:text-[#d95338] transition-colors truncate">
                        {run.workflow_name} #{run.run_number}
                      </span>
                      <Badge tone={statusTone(run.status, run.conclusion)}>
                        {run.conclusion || run.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6b655c]">
                      <span className="font-medium text-[#3f3b35]">
                        {run.repository_full_name}
                      </span>
                      {run.head_branch && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#f4f0e8] px-1.5 py-0.5 font-mono text-[10.5px] text-[#5e5950]">
                          <GitBranch className="h-3 w-3 text-[#7a7367]" />
                          {run.head_branch}
                        </span>
                      )}
                      {run.commit_message && (
                        <span className="truncate max-w-md">
                          {run.commit_message}
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    {(run.completed_at || run.started_at || run.created_at) && (
                      <span
                        className="font-mono text-[11px] text-[#8c8579]"
                        title={new Date(
                          run.completed_at || run.started_at || run.created_at
                        ).toLocaleString()}
                      >
                        {formatTimeAgo(
                          run.completed_at || run.started_at || run.created_at
                        )}
                      </span>
                    )}
                    {run.html_url && (
                      <a
                        href={run.html_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md border border-[#ded8cc] bg-white p-1.5 text-[#6b655c] hover:text-[#181715] hover:bg-[#f4f0e8]"
                        title="Open on GitHub"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Link
                      href={`/runs/${run.id}`}
                      aria-label="Inspect run"
                      className="text-[#bdb6a8] group-hover:text-[#181715] group-hover:translate-x-0.5 transition-all"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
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
