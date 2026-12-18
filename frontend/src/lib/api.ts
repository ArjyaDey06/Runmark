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

export interface GitHubInstallationOut {
  id: string;
  workspace_id: string;
  installation_id: number;
  account_login: string;
  account_type: string;
  created_at: string;
}

export interface RepositoryOut {
  id: string;
  workspace_id: string;
  installation_id: string;
  github_repo_id: number;
  owner: string;
  name: string;
  full_name: string;
  default_branch: string;
  is_private: boolean;
  monitoring_enabled: boolean;
  created_at: string;
}

export interface SyncReposResponse {
  installation: GitHubInstallationOut;
  synced_count: number;
  repositories: RepositoryOut[];
}

export interface FailedStepOut {
  number: number | null;
  name: string | null;
  conclusion: string | null;
}

export interface WorkflowJobOut {
  id: string;
  github_job_id: number;
  name: string;
  status: string;
  conclusion: string | null;
  failed_steps: FailedStepOut[] | null;
  html_url: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface WorkflowRunSummaryOut {
  id: string;
  workspace_id: string;
  repository_id: string;
  repository_full_name: string;
  github_run_id: number;
  workflow_name: string;
  run_number: number;
  run_attempt: number;
  event: string;
  status: string;
  conclusion: string | null;
  head_branch: string | null;
  head_sha: string | null;
  commit_message: string | null;
  actor_login: string | null;
  html_url: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface WorkflowRunDetailOut extends WorkflowRunSummaryOut {
  jobs: WorkflowJobOut[];
}

export interface IncidentCitationOut {
  id: string;
  source_type: string;
  reference: string;
  excerpt: string;
  verified: boolean;
}

export interface IncidentOut {
  id: string;
  workspace_id: string;
  source_type: string;
  source_id: string;
  status: string;
  category: string | null;
  summary: string | null;
  root_cause: string | null;
  next_action: string | null;
  confidence: number | null;
  provider: string | null;
  model_name: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  citations: IncidentCitationOut[];
}

export interface IncidentListItemOut extends IncidentOut {
  repository_full_name: string | null;
  workflow_name: string | null;
  run_number: number | null;
  html_url: string | null;
}

export interface DailyRunStat {
  date: string;
  passed: number;
  failed: number;
  total: number;
}

export interface CategoryStat {
  category: string;
  count: number;
}

export interface WorkspaceStatsOut {
  total_runs: number;
  passed_runs: number;
  failed_runs: number;
  pass_rate: number | null;
  total_incidents: number;
  daily_runs: DailyRunStat[];
  incident_categories: CategoryStat[];
}

export type NotificationChannelType =
  | "email"
  | "discord_webhook"
  | "slack_webhook";

export interface NotificationDestinationOut {
  id: string;
  workspace_id: string;
  name: string;
  channel_type: NotificationChannelType;
  target: string;
  is_enabled: boolean;
  created_at: string;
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

  getGitHubInstallUrl: (token: string, workspaceId: string) =>
    apiRequest<{ install_url: string }>(
      `/workspaces/${workspaceId}/github/install-url`,
      token
    ),

  listInstallations: (token: string, workspaceId: string) =>
    apiRequest<GitHubInstallationOut[]>(
      `/workspaces/${workspaceId}/github/installations`,
      token
    ),

  listMyInstallations: (token: string) =>
    apiRequest<GitHubInstallationOut[]>(`/github/my-installations`, token),

  connectGitHubInstallation: (
    token: string,
    workspaceId: string,
    installationId: number
  ) =>
    apiRequest<SyncReposResponse>(
      `/workspaces/${workspaceId}/github/installations/callback`,
      token,
      {
        method: "POST",
        body: JSON.stringify({ installation_id: installationId }),
      }
    ),

  syncInstallation: (
    token: string,
    workspaceId: string,
    installationDbId: string
  ) =>
    apiRequest<SyncReposResponse>(
      `/workspaces/${workspaceId}/github/installations/${installationDbId}/sync`,
      token,
      { method: "POST" }
    ),

  listRepositories: (token: string, workspaceId: string) =>
    apiRequest<RepositoryOut[]>(`/workspaces/${workspaceId}/repos`, token),

  toggleRepositoryMonitoring: (
    token: string,
    workspaceId: string,
    repoId: string,
    monitoringEnabled: boolean
  ) =>
    apiRequest<RepositoryOut>(
      `/workspaces/${workspaceId}/repos/${repoId}`,
      token,
      {
        method: "PATCH",
        body: JSON.stringify({ monitoring_enabled: monitoringEnabled }),
      }
    ),

  deleteRepository: (token: string, workspaceId: string, repoId: string) =>
    apiRequest<void>(`/workspaces/${workspaceId}/repos/${repoId}`, token, {
      method: "DELETE",
    }),

  bulkToggleMonitoring: (
    token: string,
    workspaceId: string,
    monitoringEnabled: boolean
  ) =>
    apiRequest<RepositoryOut[]>(
      `/workspaces/${workspaceId}/repos/bulk-monitoring`,
      token,
      {
        method: "POST",
        body: JSON.stringify({ monitoring_enabled: monitoringEnabled }),
      }
    ),

  listRuns: (
    token: string,
    workspaceId: string,
    params?: { conclusion?: string; repositoryId?: string }
  ) => {
    const qs = new URLSearchParams();
    if (params?.conclusion) qs.set("conclusion", params.conclusion);
    if (params?.repositoryId) qs.set("repository_id", params.repositoryId);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<WorkflowRunSummaryOut[]>(
      `/workspaces/${workspaceId}/runs${suffix}`,
      token
    );
  },

  getRunDetail: (token: string, workspaceId: string, runId: string) =>
    apiRequest<WorkflowRunDetailOut>(
      `/workspaces/${workspaceId}/runs/${runId}`,
      token
    ),

  listIncidents: (token: string, workspaceId: string) =>
    apiRequest<IncidentListItemOut[]>(
      `/workspaces/${workspaceId}/incidents`,
      token
    ),

  getIncidentDetail: (
    token: string,
    workspaceId: string,
    incidentId: string
  ) =>
    apiRequest<IncidentListItemOut>(
      `/workspaces/${workspaceId}/incidents/${incidentId}`,
      token
    ),

  getRunIncident: (token: string, workspaceId: string, runId: string) =>
    apiRequest<IncidentOut | null>(
      `/workspaces/${workspaceId}/runs/${runId}/incident`,
      token
    ),

  triggerRunInvestigation: (
    token: string,
    workspaceId: string,
    runId: string
  ) =>
    apiRequest<IncidentOut>(
      `/workspaces/${workspaceId}/runs/${runId}/investigate`,
      token,
      { method: "POST" }
    ),

  getWorkspaceStats: (token: string, workspaceId: string, days = 14) =>
    apiRequest<WorkspaceStatsOut>(
      `/workspaces/${workspaceId}/runs/stats?days=${days}`,
      token
    ),

  listNotificationDestinations: (token: string, workspaceId: string) =>
    apiRequest<NotificationDestinationOut[]>(
      `/workspaces/${workspaceId}/notifications`,
      token
    ),

  createNotificationDestination: (
    token: string,
    workspaceId: string,
    payload: {
      name: string;
      channel_type: NotificationChannelType;
      target: string;
    }
  ) =>
    apiRequest<NotificationDestinationOut>(
      `/workspaces/${workspaceId}/notifications`,
      token,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  toggleNotificationDestination: (
    token: string,
    workspaceId: string,
    destinationId: string,
    isEnabled: boolean
  ) =>
    apiRequest<NotificationDestinationOut>(
      `/workspaces/${workspaceId}/notifications/${destinationId}`,
      token,
      {
        method: "PATCH",
        body: JSON.stringify({ is_enabled: isEnabled }),
      }
    ),

  testNotificationDestination: (
    token: string,
    workspaceId: string,
    destinationId: string
  ) =>
    apiRequest<{ status: string }>(
      `/workspaces/${workspaceId}/notifications/${destinationId}/test`,
      token,
      { method: "POST" }
    ),

  deleteNotificationDestination: (
    token: string,
    workspaceId: string,
    destinationId: string
  ) =>
    apiRequest<void>(
      `/workspaces/${workspaceId}/notifications/${destinationId}`,
      token,
      { method: "DELETE" }
    ),
};
