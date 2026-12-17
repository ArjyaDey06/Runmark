"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FolderGit2,
  GitBranch,
  Lock,
  Globe,
  RefreshCw,
  Search,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  api,
  type GitHubInstallationOut,
  type RepositoryOut,
} from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function RepositoriesPage() {
  const { activeWorkspace, getToken } = useAuth();
  const [installations, setInstallations] = useState<GitHubInstallationOut[]>(
    []
  );
  const [repos, setRepos] = useState<RepositoryOut[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canManage =
    activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const loadData = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const [instList, repoList] = await Promise.all([
        api.listInstallations(token, activeWorkspace.id),
        api.listRepositories(token, activeWorkspace.id),
      ]);
      setInstallations(instList);
      setRepos(repoList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load repositories."
      );
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, getToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleConnectGitHub() {
    if (!activeWorkspace) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const { install_url } = await api.getGitHubInstallUrl(
        token,
        activeWorkspace.id
      );
      window.location.href = install_url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not get GitHub install URL."
      );
    }
  }

  async function handleSync() {
    if (!activeWorkspace || installations.length === 0) return;
    setSyncing(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await api.syncInstallation(
        token,
        activeWorkspace.id,
        installations[0].id
      );
      setRepos(res.repositories);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggle(repo: RepositoryOut) {
    if (!activeWorkspace || !canManage) return;
    setTogglingId(repo.id);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const updated = await api.toggleRepositoryMonitoring(
        token,
        activeWorkspace.id,
        repo.id,
        !repo.monitoring_enabled
      );
      setRepos((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Toggle failed.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleBulk(enable: boolean) {
    if (!activeWorkspace || !canManage) return;
    setSyncing(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const updated = await api.bulkToggleMonitoring(
        token,
        activeWorkspace.id,
        enable
      );
      setRepos(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk update failed.");
    } finally {
      setSyncing(false);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter((r) => r.full_name.toLowerCase().includes(q));
  }, [repos, search]);

  const monitoredCount = repos.filter((r) => r.monitoring_enabled).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Repositories
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Connect your GitHub App and choose which repositories Runmark
            monitors.
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2.5">
            {installations.length > 0 && (
              <Button
                variant="outline"
                onClick={handleSync}
                disabled={syncing}
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`}
                />
                Sync Repos
              </Button>
            )}
            <Button onClick={handleConnectGitHub}>
              <FolderGit2 className="h-4 w-4" />
              {installations.length > 0
                ? "Configure GitHub App"
                : "Connect GitHub App"}
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Connected Installation Banner */}
      {installations.length > 0 && (
        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span className="text-zinc-200">
                Connected to{" "}
                <strong className="text-emerald-300">
                  @{installations[0].account_login}
                </strong>{" "}
                ({installations[0].account_type})
              </span>
            </div>
            <Badge tone="emerald">
              {monitoredCount} of {repos.length} monitored
            </Badge>
          </CardContent>
        </Card>
      )}

      {/* Repo List */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Filter repositories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {canManage && repos.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulk(true)}
                disabled={syncing}
              >
                Enable All
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleBulk(false)}
                disabled={syncing}
              >
                Disable All
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              Loading repositories...
            </p>
          ) : repos.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <FolderGit2 className="h-8 w-8 text-zinc-600 mx-auto" />
              <p className="text-sm text-zinc-300 font-medium">
                No repositories connected yet
              </p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Install the Runmark GitHub App on your account and select your
                repositories to start monitoring GitHub Actions.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {filtered.map((repo) => (
                <div
                  key={repo.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      {repo.is_private ? (
                        <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                      )}
                      <span className="text-sm font-medium text-zinc-100 truncate">
                        {repo.full_name}
                      </span>
                      <Badge
                        tone={repo.monitoring_enabled ? "emerald" : "neutral"}
                      >
                        {repo.monitoring_enabled ? "Monitoring" : "Paused"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                      <GitBranch className="h-3 w-3" />
                      <span>{repo.default_branch}</span>
                    </div>
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={repo.monitoring_enabled}
                      disabled={togglingId === repo.id}
                      onClick={() => handleToggle(repo)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50 ${
                        repo.monitoring_enabled
                          ? "bg-emerald-500"
                          : "bg-zinc-700"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                          repo.monitoring_enabled
                            ? "translate-x-5"
                            : "translate-x-0"
                        }`}
                      />
                    </button>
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
