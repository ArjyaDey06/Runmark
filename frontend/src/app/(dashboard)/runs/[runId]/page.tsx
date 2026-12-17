"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  api,
  type IncidentOut,
  type WorkflowRunDetailOut,
} from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function WorkflowRunDetailPage() {
  const params = useParams<{ runId: string }>();
  const { activeWorkspace, getToken } = useAuth();
  const [run, setRun] = useState<WorkflowRunDetailOut | null>(null);
  const [incident, setIncident] = useState<IncidentOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [investigating, setInvestigating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!activeWorkspace || !params.runId) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const [runData, incData] = await Promise.all([
        api.getRunDetail(token, activeWorkspace.id, params.runId),
        api.getRunIncident(token, activeWorkspace.id, params.runId),
      ]);
      setRun(runData);
      setIncident(incData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load run details."
      );
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, getToken, params.runId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleInvestigate() {
    if (!activeWorkspace || !run) return;
    setInvestigating(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const inc = await api.triggerRunInvestigation(
        token,
        activeWorkspace.id,
        run.id
      );
      setIncident(inc);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Investigation trigger failed."
      );
    } finally {
      setInvestigating(false);
    }
  }

  if (loading) {
    return (
      <p className="text-xs text-[#7a7367] py-8">Loading workflow run...</p>
    );
  }

  if (error || !run) {
    return (
      <div className="space-y-3">
        <Link
          href="/runs"
          className="inline-flex items-center gap-1.5 text-xs text-[#6b655c] hover:text-[#181715]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Workflow Runs
        </Link>
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          {error || "Workflow run not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/runs"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-[#6b655c] hover:text-[#181715]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Workflow Runs
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
              {run.workflow_name} #{run.run_number}
            </h1>
            <Badge
              tone={
                run.conclusion === "success"
                  ? "emerald"
                  : run.conclusion === "failure"
                    ? "rose"
                    : "sky"
              }
            >
              {run.conclusion || run.status.replace("_", " ")}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6b655c]">
            <span className="font-medium text-[#3f3b35]">
              {run.repository_full_name}
            </span>
            {run.head_branch && (
              <span className="inline-flex items-center gap-1 font-mono">
                <GitBranch className="h-3 w-3" />
                {run.head_branch}
              </span>
            )}
            {run.head_sha && (
              <span className="font-mono text-[#8c8579]">
                {run.head_sha.slice(0, 7)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {run.conclusion && run.conclusion !== "success" && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleInvestigate}
              disabled={investigating}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {investigating
                ? "Investigating..."
                : incident
                  ? "Re-investigate"
                  : "Investigate Failure"}
            </Button>
          )}
          {run.html_url && (
            <a
              href={run.html_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#ded8cc] bg-white px-3.5 py-2 text-xs font-medium text-[#181715] hover:bg-[#f4f0e8]"
            >
              View on GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* AI Investigation Report Panel */}
      {incident && (
        <Card className="border-[#d95338]/30 bg-[#fdf9f7]">
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-[#d95338]" />
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#181715] font-semibold">
                AI Root-Cause Investigation
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {incident.category && (
                <Badge
                  tone={incident.category === "inconclusive" ? "amber" : "rose"}
                >
                  {incident.category.replace("_", " ")}
                </Badge>
              )}
              <Link
                href={`/incidents/${incident.id}`}
                className="font-mono text-[11px] text-[#6b655c] hover:text-[#181715]"
              >
                Full Report →
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {incident.status === "pending" || incident.status === "investigating" ? (
              <p className="text-xs text-[#6b655c]">
                Investigation is running in the background... click Re-investigate
                or refresh shortly.
              </p>
            ) : incident.status === "failed" ? (
              <p className="text-xs text-[#b93822]">
                Investigation error: {incident.error_message}
              </p>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#181715]">
                  {incident.summary}
                </p>
                <p className="text-xs text-[#4a463f] leading-relaxed">
                  {incident.root_cause}
                </p>
                {incident.next_action && (
                  <p className="text-xs text-[#286646] font-medium">
                    Next step: {incident.next_action}
                  </p>
                )}
                {incident.citations.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {incident.citations.map((cit) => (
                      <div
                        key={cit.id}
                        className="rounded border border-[#e6e1d7] bg-white p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-[#5e5950]">{cit.reference}</span>
                          {cit.verified && (
                            <span className="inline-flex items-center gap-1 text-[#286646]">
                              <ShieldCheck className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <pre className="font-mono text-[11px] text-[#181715] whitespace-pre-wrap">
                          {cit.excerpt}
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="border-b border-[#efeae1]">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Jobs ({run.jobs.length})
          </h2>
        </CardHeader>
        <CardContent className="pt-4">
          {run.jobs.length === 0 ? (
            <p className="text-xs text-[#7a7367] py-4">
              No job events recorded yet for this run.
            </p>
          ) : (
            <div className="space-y-3">
              {run.jobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-lg border border-[#e6e1d7] bg-[#faf8f5] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {job.status !== "completed" ? (
                        <Clock className="h-4 w-4 text-[#245e8f] animate-pulse" />
                      ) : job.conclusion === "success" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#286646]" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[#d95338]" />
                      )}
                      <span className="text-sm font-medium text-[#181715]">
                        {job.name}
                      </span>
                    </div>
                    <Badge
                      tone={
                        job.conclusion === "success"
                          ? "emerald"
                          : job.conclusion === "failure"
                            ? "rose"
                            : "sky"
                      }
                    >
                      {job.conclusion || job.status}
                    </Badge>
                  </div>

                  {job.failed_steps && job.failed_steps.length > 0 && (
                    <div className="rounded-md border border-[#f2cbc3] bg-[#fdf1ee] p-3 space-y-1">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#b93822]">
                        Failed Steps
                      </p>
                      {job.failed_steps.map((step, idx) => (
                        <p
                          key={idx}
                          className="font-mono text-xs text-[#7d2415]"
                        >
                          Step {step.number ?? "?"}: {step.name} (
                          {step.conclusion})
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
