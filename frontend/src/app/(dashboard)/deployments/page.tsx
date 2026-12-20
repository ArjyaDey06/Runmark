"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Plug,
  RefreshCw,
  Rocket,
  Search,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api, type DeploymentOut } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function statusTone(status: string): "emerald" | "rose" | "amber" | "sky" | "neutral" {
  if (status === "ready") return "emerald";
  if (status === "failed") return "rose";
  if (status === "canceled") return "amber";
  return "sky";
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

function DeployStatusIcon({ status }: { status: string }) {
  if (status === "ready") return <CheckCircle2 className="h-4 w-4 text-[#286646] shrink-0" />;
  if (status === "failed") return <XCircle className="h-4 w-4 text-[#d95338] shrink-0" />;
  return <Clock className="h-4 w-4 text-[#245e8f] animate-pulse shrink-0" />;
}

export default function DeploymentsPage() {
  const { activeWorkspace, demoRevision, getToken } = useAuth();
  const [deployments, setDeployments] = useState<DeploymentOut[]>([]);
  const [statusFilter, setStatusFilter] = useState<"" | "failed" | "ready">("");
  const [providerFilter, setProviderFilter] = useState<"" | "vercel" | "railway">("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDeployments = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const list = await api.listDeployments(token, activeWorkspace.id, {
        status: statusFilter || undefined,
        provider: providerFilter || undefined,
      });
      setDeployments(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load deployments.");
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, demoRevision, getToken, providerFilter, statusFilter]);

  useEffect(() => {
    loadDeployments();
  }, [loadDeployments]);

  async function handleSync() {
    if (!activeWorkspace) return;
    setSyncing(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.syncDeployments(token, activeWorkspace.id);
      await loadDeployments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deployment sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return deployments;
    return deployments.filter(
      (d) =>
        d.service_name.toLowerCase().includes(q) ||
        d.provider.toLowerCase().includes(q) ||
        (d.branch && d.branch.toLowerCase().includes(q)) ||
        (d.commit_message && d.commit_message.toLowerCase().includes(q))
    );
  }, [deployments, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
            Deployments
          </h1>
          <p className="mt-1 text-sm text-[#6b655c]">
            Production and preview deployments across connected Vercel and Railway services.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/integrations"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#ded8cc] bg-white px-3 py-2 text-xs font-medium text-[#181715] hover:bg-[#f4f0e8]"
          >
            <Plug className="h-3.5 w-3.5" />
            Integrations
          </Link>
          <Button variant="outline" onClick={handleSync} disabled={syncing}>
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync Deploys"}
          </Button>
        </div>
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
              {(["", "failed", "ready"] as const).map((val) => (
                <button
                  key={val || "all"}
                  type="button"
                  onClick={() => setStatusFilter(val)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    statusFilter === val
                      ? "bg-white text-[#181715] shadow-sm"
                      : "text-[#6b655c] hover:text-[#181715]"
                  }`}
                >
                  {val === "" ? "All" : val === "failed" ? "Failed" : "Ready"}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center rounded-md border border-[#e6e1d7] bg-[#faf8f5] p-0.5">
              {(["", "vercel", "railway"] as const).map((prov) => (
                <button
                  key={prov || "all-prov"}
                  type="button"
                  onClick={() => setProviderFilter(prov)}
                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    providerFilter === prov
                      ? "bg-white text-[#181715] shadow-sm"
                      : "text-[#6b655c] hover:text-[#181715]"
                  }`}
                >
                  {prov || "All Providers"}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c8579]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter service, branch..."
                className="h-7 pl-8 text-xs w-full"
              />
            </div>
          </div>

          <Badge>{filtered.length} deploys</Badge>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <p className="text-xs text-[#7a7367] py-8 text-center">
              Loading deployments...
            </p>
          ) : filtered.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2.5">
              <Rocket className="h-8 w-8 text-[#bdb6a8] mx-auto" />
              <p className="text-sm font-medium text-[#181715]">
                No deployments synced yet
              </p>
              <p className="text-xs text-[#6b655c] max-w-md mx-auto">
                Connect Vercel or Railway in Integrations, then click Sync Deploys to pull recent deployments and investigate failures.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {filtered.map((dep) => (
                <div
                  key={dep.id}
                  className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#faf8f5] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <DeployStatusIcon status={dep.status} />
                      <Link
                        href={`/deployments/${dep.id}`}
                        className="text-sm font-medium text-[#181715] hover:text-[#d95338] transition-colors truncate"
                      >
                        {dep.service_name}
                      </Link>
                      <Badge tone={statusTone(dep.status)}>{dep.status}</Badge>
                      <Badge tone="neutral">{dep.provider}</Badge>
                      <span className="font-mono text-[10.5px] text-[#7a7367]">
                        {dep.environment}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6b655c]">
                      {dep.branch && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#f4f0e8] px-1.5 py-0.5 font-mono text-[10.5px] text-[#5e5950]">
                          <GitBranch className="h-3 w-3 text-[#7a7367]" />
                          {dep.branch}
                        </span>
                      )}
                      {dep.commit_message && (
                        <span className="truncate max-w-md">
                          {dep.commit_message}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(dep.completed_at || dep.started_at || dep.created_at) && (
                      <span className="font-mono text-[11px] text-[#8c8579] mr-1">
                        {formatTimeAgo(dep.completed_at || dep.started_at || dep.created_at)}
                      </span>
                    )}
                    <Link
                      href={`/deployments/${dep.id}`}
                      className="rounded-md border border-[#ded8cc] bg-white px-3 py-1.5 text-xs font-medium text-[#181715] hover:bg-[#f4f0e8] transition-colors"
                    >
                      Inspect
                    </Link>
                    {(dep.inspector_url || dep.deploy_url) && (
                      <a
                        href={dep.inspector_url || dep.deploy_url || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md border border-[#ded8cc] bg-white p-1.5 text-[#6b655c] hover:text-[#181715] hover:bg-[#f4f0e8]"
                        title="Open in provider"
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
