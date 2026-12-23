"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type IncidentListItemOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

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

export default function IncidentsPage() {
  const { activeWorkspace, demoRevision, getToken } = useAuth();
  const [incidents, setIncidents] = useState<IncidentListItemOut[]>([]);
  const [filter, setFilter] = useState<"all" | "verified" | "inconclusive">("all");
  const [search, setSearch] = useState("");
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
  }, [activeWorkspace, demoRevision, getToken]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const filteredIncidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((inc) => {
      const verifiedCount = inc.citations.filter((c) => c.verified).length;
      if (filter === "verified" && verifiedCount === 0) return false;
      if (filter === "inconclusive" && inc.category !== "inconclusive") return false;
      if (!q) return true;
      return (
        (inc.summary && inc.summary.toLowerCase().includes(q)) ||
        (inc.repository_full_name &&
          inc.repository_full_name.toLowerCase().includes(q)) ||
        (inc.workflow_name && inc.workflow_name.toLowerCase().includes(q)) ||
        (inc.category && inc.category.toLowerCase().includes(q))
      );
    });
  }, [filter, incidents, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
            Incidents
          </h1>
          <p className="mt-0.5 text-sm text-[#6b655c]">
            Root-cause reports backed by verified log citations.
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
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#efeae1]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-[#e6e1d7] bg-[#faf8f5] p-0.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "verified", label: "Verified" },
                  { id: "inconclusive", label: "Inconclusive" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === tab.id
                      ? "bg-white text-[#181715] shadow-sm"
                      : "text-[#6b655c] hover:text-[#181715]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c8579]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search summary, repo..."
                className="h-7 pl-8 text-xs w-full"
              />
            </div>
          </div>

          <Badge>{filteredIncidents.length} total</Badge>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <p className="text-xs text-[#7a7367] py-8 text-center">
              Loading incidents...
            </p>
          ) : filteredIncidents.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2.5">
              <AlertTriangle className="h-8 w-8 text-[#bdb6a8] mx-auto" />
              <p className="text-sm font-medium text-[#181715]">
                {search || filter !== "all"
                  ? "No matching incidents"
                  : "No incidents recorded yet"}
              </p>
              <p className="text-xs text-[#6b655c] max-w-md mx-auto">
                {search || filter !== "all"
                  ? "Try adjusting your search or filter."
                  : "When a monitored workflow fails (or when you click Investigate on a failed run), Runmark generates an evidence-bound report here."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {filteredIncidents.map((inc) => {
                const verifiedCount = inc.citations.filter(
                  (c) => c.verified
                ).length;
                const confidencePct =
                  inc.confidence !== null
                    ? `${Math.round(inc.confidence * 100)}%`
                    : null;
                return (
                  <div
                    key={inc.id}
                    className="group px-4 sm:px-6 py-4 flex items-center justify-between gap-3 hover:bg-[#faf8f5] transition-colors"
                  >
                    <Link
                      href={`/incidents/${inc.id}`}
                      className="flex-1 min-w-0 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {inc.status === "completed" ? (
                          <CheckCircle2 className="h-4 w-4 text-[#d95338] shrink-0" />
                        ) : (
                          <Clock className="h-4 w-4 text-[#245e8f] animate-pulse shrink-0" />
                        )}
                        <span className="text-sm font-medium text-[#181715] group-hover:text-[#d95338] transition-colors truncate">
                          {inc.summary ||
                            `${inc.repository_full_name ?? "Workflow"} #${inc.run_number ?? ""} failure`}
                        </span>
                        {inc.category && (
                          <Badge
                            tone={
                              inc.category === "inconclusive" ? "amber" : "rose"
                            }
                          >
                            {inc.category.replace(/_/g, " ")}
                          </Badge>
                        )}
                        {confidencePct && (
                          <Badge
                            tone={
                              inc.category === "inconclusive" ? "neutral" : "emerald"
                            }
                          >
                            {confidencePct}
                          </Badge>
                        )}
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
                        {verifiedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#286646]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {verifiedCount} verified citation
                            {verifiedCount > 1 ? "s" : ""}
                          </span>
                        ) : inc.category === "inconclusive" ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#9a6315]">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            unverified excerpt
                          </span>
                        ) : null}
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="font-mono text-[11px] text-[#8c8579]"
                        title={new Date(inc.created_at).toLocaleString()}
                      >
                        {formatTimeAgo(inc.created_at)}
                      </span>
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
                      <Link
                        href={`/incidents/${inc.id}`}
                        aria-label="View report"
                        className="text-[#bdb6a8] group-hover:text-[#181715] group-hover:translate-x-0.5 transition-all"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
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
