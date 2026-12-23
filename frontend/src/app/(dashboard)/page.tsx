"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FolderGit2,
  GitBranch,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { LandingPage } from "@/components/landing-page";
import {
  api,
  type DeploymentOut,
  type RepositoryOut,
  type WorkflowRunSummaryOut,
  type WorkspaceStatsOut,
} from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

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

export default function HomeOrOverviewPage() {
  const { isAuthenticated, demoRevision, activeWorkspace, getToken } = useAuth();
  const [repos, setRepos] = useState<RepositoryOut[]>([]);
  const [runs, setRuns] = useState<WorkflowRunSummaryOut[]>([]);
  const [deployments, setDeployments] = useState<DeploymentOut[]>([]);
  const [stats, setStats] = useState<WorkspaceStatsOut | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !activeWorkspace) return;
    let cancelled = false;
    (async () => {
      setLoadingData(true);
      try {
        const token = await getToken();
        if (!token) return;
        const [repoList, runList, depList, statsData] = await Promise.all([
          api.listRepositories(token, activeWorkspace.id),
          api.listRuns(token, activeWorkspace.id),
          api.listDeployments(token, activeWorkspace.id).catch(() => []),
          api.getWorkspaceStats(token, activeWorkspace.id, 14),
        ]);
        if (!cancelled) {
          setRepos(repoList);
          setRuns(runList);
          setDeployments(depList);
          setStats(statsData);
        }
      } catch {
        // non-blocking on overview
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, demoRevision, getToken, isAuthenticated]);

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  const monitoredRepos = repos.filter((r) => r.monitoring_enabled);
  const failedRuns = runs.filter((r) => r.conclusion === "failure");
  const passedRuns = runs.filter((r) => r.conclusion === "success");
  const completedCount = failedRuns.length + passedRuns.length;
  const passRate =
    completedCount > 0
      ? `${Math.round((passedRuns.length / completedCount) * 100)}%`
      : "—";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
          Overview
        </h1>
        <p className="mt-0.5 text-sm text-[#6b655c]">
          {failedRuns.length > 0
            ? `${failedRuns.length} failed workflow${failedRuns.length > 1 ? "s" : ""} in ${activeWorkspace?.name}.`
            : `${monitoredRepos.length} monitored repositories in ${activeWorkspace?.name}.`}
        </p>
      </div>

      {/* Hairline KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-[#e6e1d7] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#e6e1d7] overflow-hidden">
        <Link
          href="/repos"
          className="p-4 space-y-1 hover:bg-[#faf8f5] transition-colors"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#7a7367]">
            Monitored Repos
          </p>
          <p className="text-2xl font-semibold tracking-tight text-[#181715]">
            {monitoredRepos.length}
            <span className="ml-1.5 font-mono text-xs font-normal text-[#8c8579]">
              / {repos.length}
            </span>
          </p>
        </Link>
        <Link
          href="/runs"
          className="p-4 space-y-1 hover:bg-[#faf8f5] transition-colors"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#7a7367]">
            Workflow Runs
          </p>
          <p className="text-2xl font-semibold tracking-tight text-[#181715]">
            {runs.length}
          </p>
        </Link>
        <Link
          href="/incidents"
          className="p-4 space-y-1 hover:bg-[#faf8f5] transition-colors"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#7a7367]">
            Failed Runs
          </p>
          <p className="text-2xl font-semibold tracking-tight text-[#d95338]">
            {failedRuns.length}
          </p>
        </Link>
        <div className="p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#7a7367]">
            Pass Rate
          </p>
          <p className="text-2xl font-semibold tracking-tight text-[#286646]">
            {passRate}
          </p>
        </div>
      </div>

      {/* Recharts Activity & Failure Breakdown */}
      {stats && <AnalyticsCharts stats={stats} />}

      {/* Repository Health Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Repository Health
          </p>
          <Link
            href="/repos"
            className="font-mono text-[11px] text-[#6b655c] hover:text-[#181715]"
          >
            {monitoredRepos.length} of {repos.length} monitored →
          </Link>
        </div>

        {loadingData && repos.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-xs text-[#7a7367]">
              Loading workspace activity...
            </CardContent>
          </Card>
        ) : repos.length === 0 ? (
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#181715]">
                  No repositories connected yet
                </p>
                <p className="text-xs text-[#6b655c]">
                  Connect the Runmark GitHub App to start monitoring workflows.
                </p>
              </div>
              <Link
                href="/repos"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#181715] px-4 py-2 text-xs font-medium text-[#faf8f5] hover:bg-[#2d2a26]"
              >
                <FolderGit2 className="h-3.5 w-3.5" />
                Connect Repos
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {repos.slice(0, 6).map((repo) => {
              const repoRuns = runs.filter((r) => r.repository_id === repo.id);
              const latest = repoRuns[0];
              return (
                <Card
                  key={repo.id}
                  className="hover:border-[#cfc7b8] transition-colors"
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#181715] truncate">
                          {repo.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#7a7367] truncate">
                          {repo.full_name}
                        </p>
                      </div>
                      <Badge tone={repo.monitoring_enabled ? "emerald" : "neutral"}>
                        {repo.monitoring_enabled ? "Active" : "Paused"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#efeae1] pt-2.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#7a7367]">
                        <GitBranch className="h-3 w-3" />
                        {repo.default_branch}
                        <span className="text-[#c9c2b4]">·</span>
                        <span>{repoRuns.length} runs</span>
                      </span>
                      {latest ? (
                        <Badge
                          tone={
                            latest.conclusion === "success"
                              ? "emerald"
                              : latest.conclusion === "failure"
                                ? "rose"
                                : "sky"
                          }
                        >
                          {latest.conclusion || latest.status}
                        </Badge>
                      ) : (
                        <span className="font-mono text-[10px] text-[#9e978b]">
                          no runs yet
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Latest Runs & Deployments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
              Latest Workflow Runs
            </span>
            <Link
              href="/runs"
              className="font-mono text-[11px] text-[#6b655c] hover:text-[#181715]"
            >
              view all →
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {runs.length === 0 ? (
              <p className="p-6 text-xs text-[#7a7367]">
                No workflow runs recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[#efeae1]">
                {runs.slice(0, 5).map((run) => (
                  <Link
                    key={run.id}
                    href={`/runs/${run.id}`}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#faf8f5] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {run.status !== "completed" ? (
                        <Clock className="h-4 w-4 text-[#245e8f] shrink-0" />
                      ) : run.conclusion === "success" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#286646] shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[#d95338] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#181715] truncate">
                          {run.repository_full_name}{" "}
                          <span className="text-[#7a7367] font-normal">
                            · {run.workflow_name} #{run.run_number}
                          </span>
                        </p>
                        {run.commit_message && (
                          <p className="text-xs text-[#7a7367] truncate">
                            {run.commit_message}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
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
                      <Badge
                        tone={
                          run.conclusion === "success"
                            ? "emerald"
                            : run.conclusion === "failure"
                              ? "rose"
                              : "sky"
                        }
                      >
                        {run.conclusion || run.status}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
              Latest Deployments
            </span>
            <Link
              href="/deployments"
              className="font-mono text-[11px] text-[#6b655c] hover:text-[#181715]"
            >
              view all →
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {deployments.length === 0 ? (
              <div className="p-6 flex items-center justify-between gap-3">
                <p className="text-xs text-[#7a7367]">
                  No deployments synced yet.
                </p>
                <Link
                  href="/integrations"
                  className="font-mono text-[11px] text-[#181715] underline underline-offset-4 hover:text-[#d95338]"
                >
                  Connect Vercel / Railway →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#efeae1]">
                {deployments.slice(0, 5).map((dep) => (
                  <Link
                    key={dep.id}
                    href={`/deployments/${dep.id}`}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#faf8f5] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {dep.status === "ready" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#286646] shrink-0" />
                      ) : dep.status === "failed" ? (
                        <XCircle className="h-4 w-4 text-[#d95338] shrink-0" />
                      ) : (
                        <Clock className="h-4 w-4 text-[#245e8f] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#181715] truncate">
                          {dep.service_name}{" "}
                          <span className="font-mono text-[11px] font-normal text-[#7a7367]">
                            · {dep.provider}
                          </span>
                        </p>
                        {dep.commit_message && (
                          <p className="text-xs text-[#7a7367] truncate">
                            {dep.commit_message}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="font-mono text-[11px] text-[#8c8579]"
                        title={new Date(
                          dep.completed_at || dep.started_at || dep.created_at
                        ).toLocaleString()}
                      >
                        {formatTimeAgo(
                          dep.completed_at || dep.started_at || dep.created_at
                        )}
                      </span>
                      <Badge
                        tone={
                          dep.status === "ready"
                            ? "emerald"
                            : dep.status === "failed"
                              ? "rose"
                              : "sky"
                        }
                      >
                        {dep.status}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
