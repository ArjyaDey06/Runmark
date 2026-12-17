"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Copy, Check, Shield, Trash2, UserPlus } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  api,
  type WorkspaceMemberOut,
  type WorkspaceRole,
} from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function SettingsPage() {
  const { activeWorkspace, user, getToken } = useAuth();
  const [members, setMembers] = useState<WorkspaceMemberOut[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>("member");
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canManage =
    activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const fetchMembers = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoadingMembers(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const list = await api.listMembers(token, activeWorkspace.id);
      setMembers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load members.");
    } finally {
      setLoadingMembers(false);
    }
  }, [activeWorkspace, getToken]);

  useEffect(() => {
    setCreatedToken(null);
    fetchMembers();
  }, [fetchMembers]);

  async function handleCreateInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await api.createInvite(token, activeWorkspace.id, {
        role: inviteRole,
        restricted_email: inviteEmail.trim() || null,
      });
      setCreatedToken(res.invite_token);
      setInviteEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create invite.");
    }
  }

  async function handleRoleChange(memberId: string, role: WorkspaceRole) {
    if (!activeWorkspace) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.updateMemberRole(token, activeWorkspace.id, memberId, role);
      await fetchMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update role.");
    }
  }

  async function handleRemove(memberId: string) {
    if (!activeWorkspace) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.removeMember(token, activeWorkspace.id, memberId);
      await fetchMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove member."
      );
    }
  }

  async function copyToken() {
    if (!createdToken) return;
    await navigator.clipboard.writeText(createdToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
          Workspace & Team Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Manage members, roles, and invitations for{" "}
          <span className="text-zinc-200 font-medium">
            {activeWorkspace?.name}
          </span>
          .
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Invite Card (Team workspaces + Owner/Admin only) */}
      {canManage && activeWorkspace && !activeWorkspace.is_personal && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Invite Team Member
              </h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleCreateInvite}
              className="flex flex-col sm:flex-row gap-3"
            >
              <Input
                type="email"
                placeholder="Optional: restrict to email (e.g. dev@team.com)"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1"
              />
              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as WorkspaceRole)
                }
                className="h-10 rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-zinc-200 focus:border-emerald-500/60 focus:outline-none"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <Button type="submit">Generate Invite Token</Button>
            </form>

            {createdToken && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-2.5">
                <code className="font-mono text-xs text-emerald-300 truncate">
                  {createdToken}
                </code>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={copyToken}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Members List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Members</h2>
          </div>
          <Badge>{members.length} total</Badge>
        </CardHeader>
        <CardContent>
          {loadingMembers ? (
            <p className="text-xs text-zinc-500 py-4">Loading members...</p>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {members.map((m) => (
                <div
                  key={m.user_id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-100">
                      {m.full_name || m.email}{" "}
                      {m.user_id === user?.id && (
                        <span className="text-xs text-zinc-500">(you)</span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-500">{m.email}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {activeWorkspace?.role === "owner" &&
                    m.role !== "owner" ? (
                      <select
                        value={m.role}
                        onChange={(e) =>
                          handleRoleChange(
                            m.user_id,
                            e.target.value as WorkspaceRole
                          )
                        }
                        className="h-8 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200"
                      >
                        <option value="member">member</option>
                        <option value="admin">admin</option>
                      </select>
                    ) : (
                      <Badge
                        tone={m.role === "owner" ? "emerald" : "neutral"}
                        className="capitalize"
                      >
                        {m.role}
                      </Badge>
                    )}

                    {canManage &&
                      m.role !== "owner" &&
                      m.user_id !== user?.id && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleRemove(m.user_id)}
                          title="Remove member"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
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
