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
  Menu,
  Plug,
  Plus,
  Rocket,
  Settings,
  Terminal,
  Ticket,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { demoStore } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const OPERATE_NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard, ready: true },
  { href: "/runs", label: "Workflow Runs", icon: Activity, ready: true },
  { href: "/deployments", label: "Deployments", icon: Rocket, ready: true },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle, ready: true },
];

const CONFIGURE_NAV = [
  { href: "/repos", label: "Repositories", icon: FolderGit2, ready: true },
  { href: "/integrations", label: "Integrations", icon: Plug, ready: true },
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
    isDemo,
    isAuthenticated,
    setActiveWorkspaceId,
    exitDemo,
    getToken,
    refreshSession,
    logout,
    loading,
    error,
  } = useAuth();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "join" | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!loading && !isAuthenticated && pathname !== "/") {
      router.replace("/login");
    }
  }, [isAuthenticated, loading, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf8f5]">
        <div className="flex items-center gap-3 text-sm text-[#6b655c]">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#d95338] border-t-transparent" />
          Loading Runmark...
        </div>
      </div>
    );
  }

  // Public visitors on "/" see the editorial Landing Page directly without the console shell
  if (!isAuthenticated) {
    if (pathname === "/") {
      return <>{children}</>;
    }
    return null;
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

  const pageLabel =
    pathname === "/"
      ? "overview"
      : pathname.replace(/^\//, "").split("/").join(" / ");

  const renderNavItem = (item: (typeof OPERATE_NAV)[number]) => {
    const Icon = item.icon;
    const active =
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`);

    if (!item.ready) {
      return (
        <div
          key={item.href}
          className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-[#a39c90] cursor-not-allowed"
        >
          <span className="flex items-center gap-2.5">
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </span>
          <span className="font-mono text-[9px] uppercase rounded bg-[#efeae1] px-1.5 py-0.5 text-[#8c8579]">
            M5
          </span>
        </div>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
          active
            ? "bg-[#ebe6dc] text-[#181715]"
            : "text-[#5e5950] hover:text-[#181715] hover:bg-[#efeae1]/70"
        )}
      >
        <Icon
          className={cn(
            "h-3.5 w-3.5",
            active ? "text-[#d95338]" : "text-[#7a7367]"
          )}
        />
        {item.label}
      </Link>
    );
  };

  const sidebarContent = (
    <>
      <div className="h-12 px-4 flex items-center gap-2 border-b border-[#e6e1d7]">
        <span className="flex h-6 w-6 items-center justify-center rounded bg-[#181715] text-[#faf8f5]">
          <Terminal className="h-3.5 w-3.5" />
        </span>
        <span className="font-semibold tracking-tight text-sm text-[#181715]">
          runmark
        </span>
        <Badge tone="amber" className="ml-auto text-[9px] px-1.5 py-0">
          Beta
        </Badge>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden ml-1 rounded p-1 text-[#7a7367] hover:text-[#181715]"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Workspace Switcher */}
      <div className="p-3 border-b border-[#e6e1d7] relative">
        <button
          type="button"
          onClick={() => setSwitcherOpen((prev) => !prev)}
          className="w-full flex items-center justify-between rounded-md border border-[#ded8cc] bg-white px-2.5 py-1.5 text-left hover:border-[#c9c2b4] transition-colors"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#181715] truncate">
              {activeWorkspace?.name ?? "Personal Workspace"}
            </p>
            <p className="font-mono text-[10px] text-[#7a7367] capitalize">
              {activeWorkspace?.is_personal ? "Personal" : "Team"} ·{" "}
              {activeWorkspace?.role ?? "owner"}
            </p>
          </div>
          <ChevronsUpDown className="h-3.5 w-3.5 text-[#8c8579] shrink-0" />
        </button>

        {switcherOpen && (
          <div className="absolute left-3 right-3 top-[60px] z-30 rounded-lg border border-[#ded8cc] bg-white p-1.5 shadow-lg space-y-1">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                type="button"
                onClick={() => {
                  setActiveWorkspaceId(ws.id);
                  setSwitcherOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between rounded px-2.5 py-1.5 text-xs transition-colors",
                  ws.id === activeWorkspace?.id
                    ? "bg-[#f4efe6] text-[#181715] font-medium"
                    : "text-[#5e5950] hover:bg-[#faf8f5]"
                )}
              >
                <span className="truncate">{ws.name}</span>
                <span className="font-mono text-[10px] text-[#8c8579] capitalize">
                  {ws.role}
                </span>
              </button>
            ))}
            <div className="my-1 border-t border-[#efeae1]" />
            <button
              type="button"
              onClick={() => {
                setModalMode("create");
                setModalError(null);
                setInputValue("");
              }}
              className="w-full flex items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#3f3b35] hover:bg-[#faf8f5]"
            >
              <Plus className="h-3.5 w-3.5 text-[#d95338]" />
              New Team Workspace
            </button>
            <button
              type="button"
              onClick={() => {
                setModalMode("join");
                setModalError(null);
                setInputValue("");
              }}
              className="w-full flex items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#3f3b35] hover:bg-[#faf8f5]"
            >
              <Ticket className="h-3.5 w-3.5 text-[#286646]" />
              Join via Invite Token
            </button>
          </div>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
        <div className="space-y-1">
          <p className="px-2.5 font-mono text-[10px] uppercase tracking-widest text-[#8c8579]">
            Operate
          </p>
          {OPERATE_NAV.map(renderNavItem)}
        </div>

        <div className="space-y-1">
          <p className="px-2.5 font-mono text-[10px] uppercase tracking-widest text-[#8c8579]">
            Configure
          </p>
          {CONFIGURE_NAV.map(renderNavItem)}
        </div>
      </nav>

      {/* Investigator Status Box + User Footer */}
      <div className="p-3 space-y-2.5 border-t border-[#e6e1d7]">
        <div className="rounded-md border border-[#e2dcd0] bg-[#faf8f5] p-2.5 space-y-1">
          <div className="flex items-center justify-between font-mono text-[10px]">
            <span className="text-[#7a7367] uppercase">Investigator</span>
            <span className="inline-flex items-center gap-1 text-[#286646]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#286646]" />
              groq
            </span>
          </div>
          <p className="font-mono text-[10px] text-[#6b655c] truncate">
            groq / ollama · supabase
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#181715] truncate">
              {user?.full_name || firebaseUser?.email || "Demo Visitor"}
            </p>
            <p className="text-[11px] text-[#7a7367] truncate">
              {user?.email || firebaseUser?.email || "demo@runmark.dev"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            title={isDemo ? "Exit demo" : "Sign out"}
            className="px-2"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#faf8f5] text-[#181715]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 border-r border-[#e6e1d7] bg-[#f6f4ef] flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#181715]/40 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-[#e6e1d7] bg-[#f6f4ef] flex flex-col shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Console Bar */}
        <header className="h-12 shrink-0 border-b border-[#e6e1d7] bg-[#faf8f5] px-4 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-md border border-[#ded8cc] bg-white p-1.5 text-[#181715] hover:bg-[#f4f0e8]"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="font-mono text-xs text-[#7a7367] truncate">
              <span className="hidden sm:inline">console </span>
              <span className="hidden sm:inline text-[#bdb6a8]">/ </span>
              <span className="text-[#181715]">{pageLabel}</span>
            </div>
          </div>

          {isDemo && (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#f0dcb4] bg-[#fdf6e9] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#9a6315]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#d95338]" />
                Demo Workspace
              </span>
              <button
                type="button"
                onClick={() => {
                  const { incidentId } = demoStore.simulateFailedRun();
                  router.push(`/incidents/${incidentId}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#181715] px-2.5 py-1 text-xs font-medium text-[#faf8f5] hover:bg-[#2c2a26] transition-colors"
              >
                <Zap className="h-3 w-3 text-[#d95338]" />
                <span className="sm:hidden">Simulate</span>
                <span className="hidden sm:inline">Simulate Failed Run</span>
              </button>
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center rounded-md border border-[#ded8cc] bg-white px-2.5 py-1 text-xs font-medium text-[#181715] hover:bg-[#f4f0e8] transition-colors"
              >
                Sign in
              </Link>
              <button
                type="button"
                onClick={() => {
                  exitDemo();
                  router.push("/");
                }}
                className="text-xs text-[#7a7367] hover:text-[#181715] px-1.5 py-1 transition-colors"
              >
                Exit
              </button>
            </div>
          )}
        </header>

        <main className="flex-1 overflow-y-auto">
          {error && (
            <div className="m-4 sm:m-6 mb-0 rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
              Backend sync warning: {error}
            </div>
          )}
          <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-8">{children}</div>
        </main>
      </div>

      {/* Create / Join Workspace Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl border border-[#ded8cc] bg-white p-6 shadow-xl space-y-4">
            <h2 className="text-base font-semibold text-[#181715]">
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
                <p className="text-xs text-[#b93822]">{modalError}</p>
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
