"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FolderGit2,
  GitBranch,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function OverviewPage() {
  const { activeWorkspace, user } = useAuth();

  const stats = [
    {
      label: "Monitored Repos",
      value: "0",
      hint: "Connect GitHub in Milestone 3",
      icon: FolderGit2,
      tone: "text-sky-400",
    },
    {
      label: "Workflow Runs (7d)",
      value: "0",
      hint: "Webhooks arrive in Milestone 4",
      icon: Activity,
      tone: "text-zinc-300",
    },
    {
      label: "Pass Rate",
      value: "—",
      hint: "Recharts analytics in Milestone 7",
      icon: CheckCircle2,
      tone: "text-emerald-400",
    },
    {
      label: "Open Incidents",
      value: "0",
      hint: "AI investigations in Milestone 5",
      icon: AlertTriangle,
      tone: "text-amber-400",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
              {activeWorkspace?.name ?? "Overview"}
            </h1>
            <Badge tone="emerald" className="capitalize">
              {activeWorkspace?.role ?? "owner"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            Signed in as {user?.email}. Monitor GitHub Actions and investigate
            failures with verifiable log evidence.
          </p>
        </div>

        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
        >
          Manage Workspace & Team
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <span className="text-xs font-medium text-zinc-400">
                  {item.label}
                </span>
                <Icon className={`h-4 w-4 ${item.tone}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tracking-tight text-zinc-50">
                  {item.value}
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">{item.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Incremental Build Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Setup Progress
            </h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-zinc-400">
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-2.5">
            <span className="text-zinc-200">
              1. Authentication & Personal Workspace
            </span>
            <Badge tone="emerald">Active</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5">
            <span>2. Connect GitHub App & Select Repositories</span>
            <Badge>Next (Milestone 3)</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5">
            <span>3. Live Webhook Monitoring & AI Root-Cause Reports</span>
            <Badge>Milestones 4–5</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
