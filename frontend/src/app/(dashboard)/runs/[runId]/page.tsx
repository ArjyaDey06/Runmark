"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type WorkflowRunDetailOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function WorkflowRunDetailPage() {
  const params = useParams<{ runId: string }>();
  const { activeWorkspace, getToken } = useAuth();
  const [run, setRun] = useState<WorkflowRunDetailOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeWorkspace || !params.runId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        if (!token) return;
        const data = await api.getRunDetail(
          token,
          activeWorkspace.id,
          params.runId
        );
        if (!cancelled) setRun(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load run details."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, getToken, params.runId]);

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
