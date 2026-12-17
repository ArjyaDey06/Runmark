"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, Copy, Check, Send, Shield, Trash2, UserPlus } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  api,
  type NotificationChannelType,
  type NotificationDestinationOut,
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

  // Notification destinations state
  const [destinations, setDestinations] = useState<NotificationDestinationOut[]>([]);
  const [destName, setDestName] = useState("");
  const [destChannel, setDestChannel] = useState<NotificationChannelType>("email");
  const [destTarget, setDestTarget] = useState("");
  const [testingId, setTestingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const canManage =
    activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const fetchMembers = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoadingMembers(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const [list, destList] = await Promise.all([
        api.listMembers(token, activeWorkspace.id),
        api.listNotificationDestinations(token, activeWorkspace.id),
      ]);
      setMembers(list);
      setDestinations(destList);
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

  async function handleAddDestination(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setError(null);
    setNotice(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.createNotificationDestination(token, activeWorkspace.id, {
        name: destName,
        channel_type: destChannel,
        target: destTarget,
      });
      setDestName("");
      setDestTarget("");
      setNotice("Notification destination added.");
      await fetchMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add destination."
      );
    }
  }

  async function handleToggleDest(dest: NotificationDestinationOut) {
    if (!activeWorkspace) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.toggleNotificationDestination(
        token,
        activeWorkspace.id,
        dest.id,
        !dest.is_enabled
      );
      await fetchMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update destination."
      );
    }
  }

  async function handleTestDest(destId: string) {
    if (!activeWorkspace) return;
    setTestingId(destId);
    setError(null);
    setNotice(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.testNotificationDestination(token, activeWorkspace.id, destId);
      setNotice("Test alert sent! Check your inbox or channel.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Test notification failed."
      );
    } finally {
      setTestingId(null);
    }
  }

  async function handleDeleteDest(destId: string) {
    if (!activeWorkspace) return;
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      await api.deleteNotificationDestination(token, activeWorkspace.id, destId);
      await fetchMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete destination."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#181715]">
          Workspace & Team Settings
        </h1>
        <p className="mt-1 text-sm text-[#6b655c]">
          Manage members, roles, and invitations for{" "}
          <span className="text-[#181715] font-medium">
            {activeWorkspace?.name}
          </span>
          .
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#f2cbc3] bg-[#fdf1ee] px-4 py-3 text-xs text-[#b93822]">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-[#c8e4d3] bg-[#eef7f1] px-4 py-3 text-xs text-[#286646]">
          {notice}
        </div>
      )}

      {/* Notification Destinations */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#d95338]" />
            <h2 className="text-sm font-semibold text-[#181715]">
              Notification Destinations
            </h2>
          </div>
          <Badge>{destinations.length} configured</Badge>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          {canManage && (
            <form
              onSubmit={handleAddDestination}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <select
                value={destChannel}
                onChange={(e) =>
                  setDestChannel(e.target.value as NotificationChannelType)
                }
                className="sm:col-span-3 h-9 rounded-md border border-[#ded8cc] bg-white px-3 text-xs text-[#181715] focus:border-[#d95338] focus:outline-none"
              >
                <option value="email">Email (Resend)</option>
                <option value="discord_webhook">Discord Webhook</option>
                <option value="slack_webhook">Slack Webhook</option>
              </select>
              <Input
                required
                placeholder="Label (e.g. On-call Email)"
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                className="sm:col-span-3"
              />
              <Input
                required
                placeholder={
                  destChannel === "email"
                    ? "dev@company.com"
                    : "https://..."
                }
                value={destTarget}
                onChange={(e) => setDestTarget(e.target.value)}
                className="sm:col-span-4"
              />
              <Button type="submit" className="sm:col-span-2">
                Add
              </Button>
            </form>
          )}

          {destinations.length === 0 ? (
            <p className="text-xs text-[#7a7367] py-2">
              No destinations added yet. Add an email, Discord webhook, or Slack
              webhook to receive failure alerts.
            </p>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {destinations.map((dest) => (
                <div
                  key={dest.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#181715]">
                        {dest.name}
                      </span>
                      <Badge tone={dest.is_enabled ? "emerald" : "neutral"}>
                        {dest.channel_type.replace("_webhook", "")}
                      </Badge>
                    </div>
                    <p className="font-mono text-[11px] text-[#7a7367] truncate max-w-md">
                      {dest.target}
                    </p>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={testingId === dest.id}
                        onClick={() => handleTestDest(dest.id)}
                      >
                        <Send className="h-3 w-3" />
                        {testingId === dest.id ? "Sending..." : "Test"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleDest(dest)}
                      >
                        {dest.is_enabled ? "Pause" : "Enable"}
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeleteDest(dest.id)}
                        title="Delete destination"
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

      {canManage && activeWorkspace && !activeWorkspace.is_personal && (
        <Card>
          <CardHeader className="border-b border-[#efeae1]">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#286646]" />
              <h2 className="text-sm font-semibold text-[#181715]">
                Invite Team Member
              </h2>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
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
                className="h-9 rounded-md border border-[#ded8cc] bg-white px-3 text-sm text-[#181715] focus:border-[#d95338] focus:outline-none"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <Button type="submit">Generate Invite Token</Button>
            </form>

            {createdToken && (
              <div className="flex items-center justify-between gap-3 rounded-md border border-[#c8e4d3] bg-[#eef7f1] px-3.5 py-2.5">
                <code className="font-mono text-xs text-[#286646] truncate">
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
                      <Check className="h-3.5 w-3.5 text-[#286646]" />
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

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1]">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#7a7367]" />
            <h2 className="text-sm font-semibold text-[#181715]">Members</h2>
          </div>
          <Badge>{members.length} total</Badge>
        </CardHeader>
        <CardContent className="pt-2">
          {loadingMembers ? (
            <p className="text-xs text-[#7a7367] py-4">Loading members...</p>
          ) : (
            <div className="divide-y divide-[#efeae1]">
              {members.map((m) => (
                <div
                  key={m.user_id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#181715]">
                      {m.full_name || m.email}{" "}
                      {m.user_id === user?.id && (
                        <span className="text-xs text-[#7a7367]">(you)</span>
                      )}
                    </p>
                    <p className="text-xs text-[#7a7367]">{m.email}</p>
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
                        className="h-8 rounded-md border border-[#ded8cc] bg-white px-2.5 text-xs text-[#181715]"
                      >
                        <option value="member">member</option>
                        <option value="admin">admin</option>
                      </select>
                    ) : (
                      <Badge
                        tone={m.role === "owner" ? "emerald" : "neutral"}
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
