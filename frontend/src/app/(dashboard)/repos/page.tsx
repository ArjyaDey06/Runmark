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
  Trash2,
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
  const [availableInstallations, setAvailableInstallations] = useState<
    GitHubInstallationOut[]
  >([]);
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
      const [instList, repoList, myInsts] = await Promise.all([
        api.listInstallations(token, activeWorkspace.id),
        api.listRepositories(token, activeWorkspace.id),
        api.listMyInstallations(token),
      ]);
      setInstallations(instList);
      setRepos(repoList);
      setAvailableInstallations(myInsts);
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

  async function handleLinkExisting(installationId: number) {
    if (!activeWorkspace || !canManage) return;
    setSyncing(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await api.connectGitHubInstallation(
        token,
        activeWorkspace.id,
        installationId
      );
      setInstallations([res.installation]);
      setRepos(res.repositories);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to link GitHub installation."
      );
    } finally {
      setSyncing(false);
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

  async function handleDeleteRepo(repo: RepositoryOut) {
    if (!activeWorkspace || !canManage) return;
    setTogglingId(repo.id);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.deleteRepository(token, activeWorkspace.id, repo.id);
      setRepos((prev) => prev.filter((r) => r.id !== repo.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove repository.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleLinkExisting(installationId: number) {
    if (!activeWorkspace || !canManage) return;
    setSyncing(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await api.connectGitHubInstallation(
        token,
        activeWorkspace.id,
        installationId
      );
      setInstallations([res.installation]);
      setRepos(res.repositories);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to link GitHub installation."
      );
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
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
              Repositories
            </h1>
            {installations.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ded8cc] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#4a463f]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#286646]" />
                @{installations[0].account_login}
                <span className="text-[#bdb6a8]">·</span>
                <span className="text-[#286646] font-medium">
                  {monitoredCount}/{repos.length} active
                </span>
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#6b655c]">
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
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#efeae1]">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-[#8c8579] absolute left-3 top-1/2 -translate-y-1/2" />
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

        <CardContent className="pt-2">
          {loading ? (
            <p className="text-xs text-[#7a7367] py-8 text-center">
              Loading repositories...
            </p>
          ) : repos.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <FolderGit2 className="h-8 w-8 text-[#bdb6a8] mx-auto" />
              <p className="text-sm text-[#181715] font-medium">
                No repositories connected yet
              </p>
              <p className="text-xs text-[#6b655c] max-w-md mx-auto">
                Install the Runmark GitHub App on your account and select your
                repositories to start monitoring GitHub Actions.
              </p>
              {canManage &&
                installations.length === 0 &&
                availableInstallations.length > 0 && (
                  <div className="pt-2 flex flex-wrap justify-center gap-2">
                    {availableInstallations.map((inst) => (
                      <Button
                        key={inst.installation_id}
                        variant="secondary"
                        size="sm"
                        disabled={syncing}
                        onClick={() => handleLinkExisting(inst.installation_id)}
                      >
                        {syncing
                          ? "Linking..."
                          : `Link existing @${inst.account_login}`}
                      </Button>
                    ))}
                  </div>
                )}
            </div>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {filtered.map((repo) => (
                <div
                  key={repo.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      {repo.is_private ? (
                        <Lock className="h-3.5 w-3.5 text-[#9a6315] shrink-0" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-[#7a7367] shrink-0" />
                      )}
                      <span className="text-sm font-medium text-[#181715] truncate">
                        {repo.full_name}
                      </span>
                      <Badge
                        tone={repo.monitoring_enabled ? "emerald" : "neutral"}
                      >
                        {repo.monitoring_enabled ? "Monitoring" : "Paused"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#7a7367]">
                      <GitBranch className="h-3 w-3" />
                      <span>{repo.default_branch}</span>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={repo.monitoring_enabled}
                        disabled={togglingId === repo.id}
                        onClick={() => handleToggle(repo)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#286646]/30 disabled:opacity-50 ${
                          repo.monitoring_enabled
                            ? "bg-[#286646]"
                            : "bg-[#d5cfc3]"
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
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={togglingId === repo.id}
                        onClick={() => handleDeleteRepo(repo)}
                        title="Remove repository from this workspace"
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
    </div>
  );
}
