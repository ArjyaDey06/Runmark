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
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type DeploymentDetailOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function DeploymentDetailPage() {
  const params = useParams<{ id: string }>();
  const { activeWorkspace, demoRevision, getToken } = useAuth();
  const [detail, setDetail] = useState<DeploymentDetailOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [investigating, setInvestigating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!activeWorkspace || !params?.id) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const data = await api.getDeploymentDetail(token, activeWorkspace.id, params.id);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load deployment.");
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, demoRevision, getToken, params?.id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleInvestigate() {
    if (!activeWorkspace || !detail) return;
    setInvestigating(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.triggerDeploymentInvestigation(token, activeWorkspace.id, detail.id);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Investigation failed.");
    } finally {
      setInvestigating(false);
    }
  }

  if (loading) {
    return <p className="text-xs text-[#7a7367] py-12">Loading deployment...</p>;
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <Link href="/deployments" className="inline-flex items-center gap-1.5 text-xs text-[#6b655c] hover:text-[#181715]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Deployments
        </Link>
        <p className="text-sm text-[#b93822]">{error || "Deployment not found."}</p>
      </div>
    );
  }

  const inc = detail.incident;

  return (
    <div className="space-y-6">
      <Link
        href="/deployments"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-[#6b655c] hover:text-[#181715]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Deployments
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {detail.status === "ready" ? (
              <CheckCircle2 className="h-5 w-5 text-[#286646]" />
            ) : detail.status === "failed" ? (
              <XCircle className="h-5 w-5 text-[#d95338]" />
            ) : (
              <Clock className="h-5 w-5 text-[#245e8f]" />
            )}
            <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
              {detail.service_name}
            </h1>
            <Badge tone={detail.status === "failed" ? "rose" : detail.status === "ready" ? "emerald" : "sky"}>
              {detail.status}
            </Badge>
            <Badge tone="neutral">{detail.provider}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6b655c]">
            <span className="font-mono">{detail.environment}</span>
            {detail.branch && (
              <span className="inline-flex items-center gap-1 font-mono">
                <GitBranch className="h-3 w-3" />
                {detail.branch}
              </span>
            )}
            {detail.commit_sha && (
              <span className="font-mono">{detail.commit_sha.slice(0, 7)}</span>
            )}
            {detail.commit_message && <span>{detail.commit_message}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={handleInvestigate} disabled={investigating}>
            <Sparkles className="h-3.5 w-3.5" />
            {investigating ? "Investigating..." : inc ? "Re-investigate" : "Investigate"}
          </Button>
          {(detail.inspector_url || detail.deploy_url) && (
            <a
              href={detail.inspector_url || detail.deploy_url || "#"}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#ded8cc] bg-white px-3 py-2 text-xs font-medium text-[#181715] hover:bg-[#f4f0e8]"
            >
              Open in {detail.provider}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          {error}
        </div>
      )}

      {inc ? (
        <Card className="border-[#ded8cc]">
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#d95338]">
                AI Root-Cause Investigation
              </span>
              {inc.category && (
                <Badge tone={inc.category === "inconclusive" ? "amber" : "rose"}>
                  {inc.category.replace(/_/g, " ")}
                </Badge>
              )}
              {inc.confidence !== null && (
                <Badge tone={inc.category === "inconclusive" ? "neutral" : "emerald"}>
                  {Math.round(inc.confidence * 100)}% confidence
                </Badge>
              )}
            </div>
            <span className="font-mono text-[11px] text-[#7a7367]">{inc.status}</span>
          </CardHeader>

          <CardContent className="pt-5 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#181715]">
                {inc.summary || "Investigation in progress..."}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-[#e6e1d7] bg-[#faf8f5] p-4 space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#7a7367]">
                  Root Cause
                </p>
                <p className="text-xs leading-relaxed text-[#3f3b35]">
                  {inc.root_cause || "Pending..."}
                </p>
              </div>
              <div className="rounded-lg border border-[#c8e4d3] bg-[#eef7f1] p-4 space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#286646]">
                  Suggested Fix
                </p>
                <p className="text-xs leading-relaxed text-[#181715]">
                  {inc.next_action || "Pending..."}
                </p>
              </div>
            </div>

            {inc.citations.length > 0 && (
              <div className="space-y-2.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#7a7367]">
                  Supporting Log Evidence ({inc.citations.length})
                </p>
                {inc.citations.map((cit) => (
                  <div
                    key={cit.id}
                    className="rounded-lg border border-[#e6e1d7] bg-[#faf8f5] overflow-hidden"
                  >
                    <div className="flex items-center justify-between border-b border-[#efeae1] px-3 py-1.5 font-mono text-[10.5px]">
                      <span className="text-[#5e5950]">{cit.reference}</span>
                      {cit.verified ? (
                        <span className="inline-flex items-center gap-1 text-[#286646]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified in log
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#9a6315]">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Unverified
                        </span>
                      )}
                    </div>
                    <pre className="p-3 font-mono text-[11px] leading-5 text-[#181715] overflow-x-auto">
                      {cit.excerpt}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6 text-xs text-[#6b655c]">
            No incident opened for this deployment. Click <strong>Investigate</strong> to fetch and analyze its logs.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
