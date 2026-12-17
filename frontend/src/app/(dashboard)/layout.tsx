"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ChevronsUpDown,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Terminal,
  Ticket,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard, ready: true },
  { href: "/repos", label: "Repositories", icon: FolderGit2, ready: false },
  { href: "/runs", label: "Workflow Runs", icon: Activity, ready: false },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle, ready: false },
  { href: "/settings", label: "Team & Settings", icon: Settings, ready: true },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    firebaseUser,
    user,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    getToken,
    refreshSession,
    logout,
    loading,
    error,
  } = useAuth();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "join" | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !firebaseUser) {
      router.replace("/login");
    }
  }, [firebaseUser, loading, router]);

  if (loading || !firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090a0e]">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          Loading Runmark workspace...
        </div>
      </div>
    );
  }

  async function handleModalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    setBusy(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated");

      if (modalMode === "create") {
        const ws = await api.createWorkspace(token, inputValue);
        await refreshSession();
        setActiveWorkspaceId(ws.id);
      } else if (modalMode === "join") {
        const ws = await api.acceptInvite(token, inputValue);
        await refreshSession();
        setActiveWorkspaceId(ws.id);
      }
      setModalMode(null);
      setInputValue("");
      setSwitcherOpen(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-[#090a0e] text-zinc-100">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-zinc-800/80 bg-[#0b0d13] flex flex-col">
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-zinc-800/70">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Terminal className="h-4 w-4" />
          </div>
          <span className="font-semibold tracking-tight text-zinc-100">
            Runmark
          </span>
          <Badge tone="emerald" className="ml-auto text-[10px] px-2">
            Beta
          </Badge>
        </div>

        {/* Workspace Switcher */}
        <div className="p-3 border-b border-zinc-800/70 relative">
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            className="w-full flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-left hover:border-zinc-700 transition-colors"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-100 truncate">
                {activeWorkspace?.name ?? "Personal Workspace"}
              </p>
              <p className="text-[11px] text-zinc-500 capitalize">
                {activeWorkspace?.is_personal ? "Personal" : "Team"} ·{" "}
                {activeWorkspace?.role ?? "owner"}
              </p>
            </div>
            <ChevronsUpDown className="h-4 w-4 text-zinc-500 shrink-0" />
          </button>

          {switcherOpen && (
            <div className="absolute left-3 right-3 top-[66px] z-30 rounded-xl border border-zinc-800 bg-[#12151e] p-1.5 shadow-2xl space-y-1">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setActiveWorkspaceId(ws.id);
                    setSwitcherOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors",
                    ws.id === activeWorkspace?.id
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "text-zinc-300 hover:bg-zinc-800/70"
                  )}
                >
                  <span className="truncate">{ws.name}</span>
                  <span className="text-[10px] text-zinc-500 capitalize">
                    {ws.role}
                  </span>
                </button>
              ))}
              <div className="my-1 border-t border-zinc-800" />
              <button
                type="button"
                onClick={() => {
                  setModalMode("create");
                  setModalError(null);
                  setInputValue("");
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800/70"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-400" />
                New Team Workspace
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalMode("join");
                  setModalError(null);
                  setInputValue("");
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800/70"
              >
                <Ticket className="h-3.5 w-3.5 text-sky-400" />
                Join via Invite Token
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            if (!item.ready) {
              return (
                <div
                  key={item.href}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-zinc-600 cursor-not-allowed"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  <span className="text-[10px] rounded bg-zinc-900 px-1.5 py-0.5 border border-zinc-800">
                    Soon
                  </span>
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-3 border-t border-zinc-800/70 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-200 truncate">
              {user?.full_name || firebaseUser.email}
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              {user?.email || firebaseUser.email}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            title="Sign out"
            className="px-2"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {error && (
          <div className="m-6 mb-0 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            Backend sync warning: {error}
          </div>
        )}
        <div className="max-w-6xl mx-auto p-6 md:p-8">{children}</div>
      </main>

      {/* Create / Join Workspace Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#12151e] p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-semibold text-zinc-100">
              {modalMode === "create"
                ? "Create Team Workspace"
                : "Join Team Workspace"}
            </h2>
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <Input
                required
                placeholder={
                  modalMode === "create"
                    ? "e.g. Platform Engineering"
                    : "Paste invite token"
                }
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
              {modalError && (
                <p className="text-xs text-rose-400">{modalError}</p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setModalMode(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy
                    ? "Working..."
                    : modalMode === "create"
                      ? "Create"
                      : "Join"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
