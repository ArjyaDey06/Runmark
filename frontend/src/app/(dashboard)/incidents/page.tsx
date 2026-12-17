"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type IncidentListItemOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function IncidentsPage() {
  const { activeWorkspace, getToken } = useAuth();
  const [incidents, setIncidents] = useState<IncidentListItemOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadIncidents = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const list = await api.listIncidents(token, activeWorkspace.id);
      setIncidents(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load incidents."
      );
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, getToken]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
            Incidents
          </h1>
          <p className="mt-1 text-sm text-[#6b655c]">
            Evidence-backed AI root-cause investigations for failed workflows.
          </p>
        </div>

        <Button variant="outline" onClick={loadIncidents} disabled={loading}>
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
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Investigation Reports
          </span>
          <Badge>{incidents.length} total</Badge>
        </CardHeader>

        <CardContent className="pt-2">
          {loading ? (
            <p className="text-xs text-[#7a7367] py-8 text-center">
              Loading incidents...
            </p>
          ) : incidents.length === 0 ? (
            <div className="py-12 text-center space-y-2.5">
              <AlertTriangle className="h-8 w-8 text-[#bdb6a8] mx-auto" />
              <p className="text-sm font-medium text-[#181715]">
                No incidents recorded yet
              </p>
              <p className="text-xs text-[#6b655c] max-w-md mx-auto">
                When a monitored workflow fails (or when you click Investigate on
                a failed run), Runmark generates an evidence-bound report here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {incidents.map((inc) => {
                const verifiedCount = inc.citations.filter(
                  (c) => c.verified
                ).length;
                return (
                  <div
                    key={inc.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {inc.status === "completed" ? (
                          <CheckCircle2 className="h-4 w-4 text-[#d95338] shrink-0" />
                        ) : (
                          <Clock className="h-4 w-4 text-[#245e8f] animate-pulse shrink-0" />
                        )}
                        <Link
                          href={`/incidents/${inc.id}`}
                          className="text-sm font-medium text-[#181715] hover:text-[#d95338] transition-colors truncate"
                        >
                          {inc.summary ||
                            `${inc.repository_full_name ?? "Workflow"} #${inc.run_number ?? ""} failure`}
                        </Link>
                        {inc.category && (
                          <Badge
                            tone={
                              inc.category === "inconclusive" ? "amber" : "rose"
                            }
                          >
                            {inc.category.replace("_", " ")}
                          </Badge>
                        )}
                        <Badge tone="neutral">{inc.status}</Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#6b655c]">
                        {inc.repository_full_name && (
                          <span className="font-medium text-[#3f3b35]">
                            {inc.repository_full_name}
                          </span>
                        )}
                        {inc.workflow_name && (
                          <span className="font-mono text-[11px] text-[#7a7367]">
                            {inc.workflow_name} #{inc.run_number}
                          </span>
                        )}
                        {verifiedCount > 0 && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#286646]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {verifiedCount} verified citation
                            {verifiedCount > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/incidents/${inc.id}`}
                        className="rounded-md border border-[#ded8cc] bg-white px-3 py-1.5 text-xs font-medium text-[#181715] hover:bg-[#f4f0e8]"
                      >
                        View Report
                      </Link>
                      {inc.html_url && (
                        <a
                          href={inc.html_url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-md border border-[#ded8cc] bg-white p-1.5 text-[#6b655c] hover:text-[#181715] hover:bg-[#f4f0e8]"
                          title="Open on GitHub"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
