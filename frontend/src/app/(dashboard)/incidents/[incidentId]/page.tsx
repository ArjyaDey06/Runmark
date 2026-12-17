"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type IncidentListItemOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function IncidentDetailPage() {
  const params = useParams<{ incidentId: string }>();
  const { activeWorkspace, getToken } = useAuth();
  const [incident, setIncident] = useState<IncidentListItemOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeWorkspace || !params.incidentId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        if (!token) return;
        const data = await api.getIncidentDetail(
          token,
          activeWorkspace.id,
          params.incidentId
        );
        if (!cancelled) setIncident(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load incident."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, getToken, params.incidentId]);

  if (loading) {
    return (
      <p className="text-xs text-[#7a7367] py-8">Loading investigation...</p>
    );
  }

  if (error || !incident) {
    return (
      <div className="space-y-3">
        <Link
          href="/incidents"
          className="inline-flex items-center gap-1.5 text-xs text-[#6b655c] hover:text-[#181715]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Incidents
        </Link>
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          {error || "Incident not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/incidents"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-[#6b655c] hover:text-[#181715]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Incidents
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {incident.category && (
              <Badge
                tone={incident.category === "inconclusive" ? "amber" : "rose"}
              >
                {incident.category.replace("_", " ")}
              </Badge>
            )}
            <Badge tone="neutral">{incident.status}</Badge>
            {incident.confidence !== null && (
              <Badge tone="emerald">
                {Math.round(incident.confidence * 100)}% confidence
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
            {incident.summary || "Investigation Report"}
          </h1>
          <p className="text-xs text-[#6b655c]">
            {incident.repository_full_name} · {incident.workflow_name} #
            {incident.run_number}
            {incident.provider && (
              <span className="font-mono text-[#8c8579]">
                {" "}
                · {incident.provider}/{incident.model_name}
              </span>
            )}
          </p>
        </div>

        {incident.html_url && (
          <a
            href={incident.html_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#ded8cc] bg-white px-3.5 py-2 text-xs font-medium text-[#181715] hover:bg-[#f4f0e8] shrink-0"
          >
            View Run on GitHub
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {incident.error_message && (
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          Worker error: {incident.error_message}
        </div>
      )}

      {/* Root Cause & Next Action */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="border-b border-[#efeae1]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
              <Search className="h-3.5 w-3.5 text-[#d95338]" />
              Root Cause
            </span>
          </CardHeader>
          <CardContent className="pt-4 text-sm text-[#3f3b35] leading-relaxed">
            {incident.root_cause || "Investigation pending..."}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-[#efeae1]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#286646]" />
              Suggested Fix / Next Action
            </span>
          </CardHeader>
          <CardContent className="pt-4 text-sm text-[#3f3b35] leading-relaxed">
            {incident.next_action || "—"}
          </CardContent>
        </Card>
      </div>

      {/* Citations */}
      <Card>
        <CardHeader className="border-b border-[#efeae1]">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Supporting Log Evidence ({incident.citations.length})
          </span>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          {incident.citations.length === 0 ? (
            <p className="text-xs text-[#7a7367]">
              No verbatim citations attached.
            </p>
          ) : (
            incident.citations.map((cit) => (
              <div
                key={cit.id}
                className="rounded-lg border border-[#e6e1d7] bg-[#faf8f5] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-[#3f3b35]">
                    {cit.reference}
                  </span>
                  {cit.verified ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#286646]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified in log
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#9a6315]">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Unverified
                    </span>
                  )}
                </div>
                <pre className="overflow-x-auto rounded border border-[#e9e4da] bg-white p-2.5 font-mono text-xs text-[#181715] whitespace-pre-wrap">
                  {cit.excerpt}
                </pre>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
