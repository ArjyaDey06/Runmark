"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Plug,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  api,
  type MonitoredServiceOut,
  type ProviderConnectionOut,
  type SupportedProviderOut,
} from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function IntegrationsPage() {
  const { activeWorkspace, demoRevision, getToken } = useAuth();
  const [supported, setSupported] = useState<SupportedProviderOut[]>([]);
  const [connections, setConnections] = useState<ProviderConnectionOut[]>([]);
  const [services, setServices] = useState<MonitoredServiceOut[]>([]);
  const [provider, setProvider] = useState("vercel");
  const [apiToken, setApiToken] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const canManage =
    activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const loadAll = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const [sup, conns, svcs] = await Promise.all([
        api.listSupportedProviders(token, activeWorkspace.id),
        api.listIntegrations(token, activeWorkspace.id),
        api.listServices(token, activeWorkspace.id),
      ]);
      setSupported(sup);
      setConnections(conns);
      setServices(svcs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load integrations.");
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, demoRevision, getToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace || !canManage) return;
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await api.connectIntegration(token, activeWorkspace.id, {
        provider,
        api_token: apiToken,
        display_name: displayName.trim() || undefined,
      });
      setApiToken("");
      setDisplayName("");
      setMessage(`Connected ${res.connection.display_name} and synced ${res.services.length} services.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect provider.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleService(svc: MonitoredServiceOut) {
    if (!activeWorkspace || !canManage) return;
    try {
      const token = await getToken();
      if (!token) return;
      const updated = await api.toggleServiceMonitoring(
        token,
        activeWorkspace.id,
        svc.id,
        !svc.monitoring_enabled
      );
      setServices((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Toggle failed.");
    }
  }

  async function handleSyncConnection(connId: string) {
    if (!activeWorkspace || !canManage) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.syncIntegration(token, activeWorkspace.id, connId);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed.");
    }
  }

  async function handleDeleteConnection(connId: string) {
    if (!activeWorkspace || !canManage) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.deleteIntegration(token, activeWorkspace.id, connId);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove integration.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
          Integrations
        </h1>
        <p className="mt-1 text-sm text-[#6b655c]">
          Connect Vercel or Railway with a read-only API token to monitor deployments and investigate build or runtime failures.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-[#c8e4d3] bg-[#eef7f1] px-4 py-3 text-xs text-[#286646]">
          {message}
        </div>
      )}

      {canManage && (
        <Card>
          <CardHeader className="border-b border-[#efeae1]">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
              Connect Hosting Provider
            </span>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleConnect} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="h-9 rounded-md border border-[#ded8cc] bg-white px-3 text-xs text-[#181715]"
              >
                {(supported.length > 0
                  ? supported
                  : [
                      { id: "vercel", name: "Vercel" },
                      { id: "railway", name: "Railway" },
                    ]
                ).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Label (optional)"
                className="h-9 text-xs"
              />

              <Input
                required
                type="password"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Paste API token..."
                className="h-9 text-xs"
              />

              <Button type="submit" disabled={submitting} className="h-9">
                <Plug className="h-3.5 w-3.5" />
                {submitting ? "Verifying..." : "Connect & Sync"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Connected Providers */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Connected Accounts
          </span>
          <Badge>{connections.length} active</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="text-xs text-[#7a7367] p-6">Loading integrations...</p>
          ) : connections.length === 0 ? (
            <p className="text-xs text-[#7a7367] p-6">
              No hosting providers connected yet.
            </p>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {connections.map((conn) => (
                <div
                  key={conn.id}
                  className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-[#286646] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#181715] truncate">
                        {conn.display_name}
                      </p>
                      <p className="font-mono text-[11px] text-[#7a7367] uppercase">
                        {conn.provider}
                      </p>
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSyncConnection(conn.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Sync
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteConnection(conn.id)}
                        className="text-[#b93822]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monitored Services */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Monitored Services
          </span>
          <Badge>{services.filter((s) => s.monitoring_enabled).length} enabled</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {services.length === 0 ? (
            <p className="text-xs text-[#7a7367] p-6">
              Connect a provider above to sync projects and services.
            </p>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-[#181715] truncate">
                        {svc.name}
                      </p>
                      <Badge tone="neutral">{svc.provider}</Badge>
                      {svc.framework && (
                        <span className="font-mono text-[10.5px] text-[#7a7367]">
                          {svc.framework}
                        </span>
                      )}
                    </div>
                    {svc.production_url && (
                      <p className="font-mono text-[11px] text-[#7a7367] truncate">
                        {svc.production_url}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={() => handleToggleService(svc)}
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                      svc.monitoring_enabled ? "bg-[#286646]" : "bg-[#d8d3c8]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                        svc.monitoring_enabled ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
