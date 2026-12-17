export type WorkspaceRole = "owner" | "admin" | "member";

export interface UserOut {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  is_personal: boolean;
  role: WorkspaceRole;
  created_at: string;
}

export interface AuthSessionResponse {
  user: UserOut;
  workspaces: WorkspaceSummary[];
}

export interface WorkspaceMemberOut {
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: WorkspaceRole;
  joined_at: string;
}

export interface InviteCreateResponse {
  id: string;
  workspace_id: string;
  role: WorkspaceRole;
  restricted_email: string | null;
  expires_at: string;
  invite_token: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

async function apiRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  syncSession: (token: string) =>
    apiRequest<AuthSessionResponse>("/auth/session", token, { method: "POST" }),

  listWorkspaces: (token: string) =>
    apiRequest<WorkspaceSummary[]>("/workspaces", token),

  createWorkspace: (token: string, name: string) =>
    apiRequest<WorkspaceSummary>("/workspaces", token, {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  listMembers: (token: string, workspaceId: string) =>
    apiRequest<WorkspaceMemberOut[]>(`/workspaces/${workspaceId}/members`, token),

  updateMemberRole: (
    token: string,
    workspaceId: string,
    memberUserId: string,
    role: WorkspaceRole
  ) =>
    apiRequest<WorkspaceMemberOut>(
      `/workspaces/${workspaceId}/members/${memberUserId}`,
      token,
      {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }
    ),

  removeMember: (token: string, workspaceId: string, memberUserId: string) =>
    apiRequest<void>(`/workspaces/${workspaceId}/members/${memberUserId}`, token, {
      method: "DELETE",
    }),

  createInvite: (
    token: string,
    workspaceId: string,
    payload: { role: WorkspaceRole; restricted_email?: string | null }
  ) =>
    apiRequest<InviteCreateResponse>(`/workspaces/${workspaceId}/invites`, token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  acceptInvite: (token: string, inviteToken: string) =>
    apiRequest<WorkspaceSummary>("/workspaces/invites/accept", token, {
      method: "POST",
      body: JSON.stringify({ token: inviteToken }),
    }),
};
