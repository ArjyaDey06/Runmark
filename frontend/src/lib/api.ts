import { DEMO_TOKEN, demoStore } from "./demo-store";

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

export interface SupportedProviderOut {
  id: string;
  name: string;
}

export interface ProviderConnectionOut {
  id: string;
  workspace_id: string;
  provider: string;
  display_name: string;
  external_account_id: string | null;
  is_active: boolean;
  last_synced_at: string | null;
  created_at: string;
}

export interface MonitoredServiceOut {
  id: string;
  workspace_id: string;
  connection_id: string;
  provider: string;
  external_service_id: string;
  name: string;
  framework: string | null;
  production_url: string | null;
  repo_full_name: string | null;
  monitoring_enabled: boolean;
  created_at: string;
}

export interface DeploymentOut {
  id: string;
  workspace_id: string;
  service_id: string;
  service_name: string;
  provider: string;
  external_deployment_id: string;
  status: string;
  environment: string;
  branch: string | null;
  commit_sha: string | null;
  commit_message: string | null;
  actor_login: string | null;
  deploy_url: string | null;
  inspector_url: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface DeploymentDetailOut extends DeploymentOut {
  incident: IncidentOut | null;
}

export interface ProviderConnectResponse {
  connection: ProviderConnectionOut;
  services: MonitoredServiceOut[];
}

export interface SyncDeploymentsResponse {
  synced_deployments: number;
  triggered_investigations: number;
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
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.getSession())
      : apiRequest<AuthSessionResponse>("/auth/session", token, { method: "POST" }),

  listWorkspaces: (token: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listWorkspaces())
      : apiRequest<WorkspaceSummary[]>("/workspaces", token),

  createWorkspace: (token: string, name: string) =>
    token === DEMO_TOKEN
      ? Promise.reject(new Error("Demo mode: sign in with Google to create team workspaces."))
      : apiRequest<WorkspaceSummary>("/workspaces", token, {
          method: "POST",
          body: JSON.stringify({ name }),
        }),

  listMembers: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listMembers())
      : apiRequest<WorkspaceMemberOut[]>(`/workspaces/${workspaceId}/members`, token),

  updateMemberRole: (
    token: string,
    workspaceId: string,
    memberUserId: string,
    role: WorkspaceRole
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() => demoStore.updateMemberRole(memberUserId, role))
      : apiRequest<WorkspaceMemberOut>(
          `/workspaces/${workspaceId}/members/${memberUserId}`,
          token,
          {
            method: "PATCH",
            body: JSON.stringify({ role }),
          }
        ),

  removeMember: (token: string, workspaceId: string, memberUserId: string) =>
    token === DEMO_TOKEN
      ? Promise.reject(new Error("Demo mode: sign in with Google to manage team members."))
      : apiRequest<void>(`/workspaces/${workspaceId}/members/${memberUserId}`, token, {
          method: "DELETE",
        }),

  createInvite: (
    token: string,
    workspaceId: string,
    payload: { role: WorkspaceRole; restricted_email?: string | null }
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() => demoStore.createInvite())
      : apiRequest<InviteCreateResponse>(`/workspaces/${workspaceId}/invites`, token, {
          method: "POST",
          body: JSON.stringify(payload),
        }),

  acceptInvite: (token: string, inviteToken: string) =>
    token === DEMO_TOKEN
      ? Promise.reject(new Error("Demo mode: sign in with Google to join workspaces."))
      : apiRequest<WorkspaceSummary>("/workspaces/invites/accept", token, {
          method: "POST",
          body: JSON.stringify({ token: inviteToken }),
        }),

  getGitHubInstallUrl: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.reject(new Error("Demo mode: sign in with Google to connect GitHub."))
      : apiRequest<{ install_url: string }>(
          `/workspaces/${workspaceId}/github/install-url`,
          token
        ),

  listInstallations: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listInstallations())
      : apiRequest<GitHubInstallationOut[]>(
          `/workspaces/${workspaceId}/github/installations`,
          token
        ),

  listMyInstallations: (token: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listInstallations())
      : apiRequest<GitHubInstallationOut[]>(`/github/my-installations`, token),

  connectGitHubInstallation: (
    token: string,
    workspaceId: string,
    installationId: number
  ) =>
    token === DEMO_TOKEN
      ? Promise.reject(new Error("Demo mode: sign in with Google to connect GitHub."))
      : apiRequest<SyncReposResponse>(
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
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.syncInstallation())
      : apiRequest<SyncReposResponse>(
          `/workspaces/${workspaceId}/github/installations/${installationDbId}/sync`,
          token,
          { method: "POST" }
        ),

  listRepositories: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listRepositories())
      : apiRequest<RepositoryOut[]>(`/workspaces/${workspaceId}/repos`, token),

  toggleRepositoryMonitoring: (
    token: string,
    workspaceId: string,
    repoId: string,
    monitoringEnabled: boolean
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() =>
          demoStore.toggleRepositoryMonitoring(repoId, monitoringEnabled)
        )
      : apiRequest<RepositoryOut>(
          `/workspaces/${workspaceId}/repos/${repoId}`,
          token,
          {
            method: "PATCH",
            body: JSON.stringify({ monitoring_enabled: monitoringEnabled }),
          }
        ),

  deleteRepository: (token: string, workspaceId: string, repoId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.deleteRepository(repoId))
      : apiRequest<void>(`/workspaces/${workspaceId}/repos/${repoId}`, token, {
          method: "DELETE",
        }),

  bulkToggleMonitoring: (
    token: string,
    workspaceId: string,
    monitoringEnabled: boolean
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.bulkToggleMonitoring(monitoringEnabled))
      : apiRequest<RepositoryOut[]>(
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
    if (token === DEMO_TOKEN) {
      return Promise.resolve(demoStore.listRuns(params));
    }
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
    token === DEMO_TOKEN
      ? Promise.resolve().then(() => demoStore.getRunDetail(runId))
      : apiRequest<WorkflowRunDetailOut>(
          `/workspaces/${workspaceId}/runs/${runId}`,
          token
        ),

  listIncidents: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listIncidents())
      : apiRequest<IncidentListItemOut[]>(
          `/workspaces/${workspaceId}/incidents`,
          token
        ),

  getIncidentDetail: (
    token: string,
    workspaceId: string,
    incidentId: string
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() => demoStore.getIncidentDetail(incidentId))
      : apiRequest<IncidentListItemOut>(
          `/workspaces/${workspaceId}/incidents/${incidentId}`,
          token
        ),

  getRunIncident: (token: string, workspaceId: string, runId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.getRunIncident(runId))
      : apiRequest<IncidentOut | null>(
          `/workspaces/${workspaceId}/runs/${runId}/incident`,
          token
        ),

  triggerRunInvestigation: (
    token: string,
    workspaceId: string,
    runId: string
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() => demoStore.triggerRunInvestigation(runId))
      : apiRequest<IncidentOut>(
          `/workspaces/${workspaceId}/runs/${runId}/investigate`,
          token,
          { method: "POST" }
        ),

  getWorkspaceStats: (token: string, workspaceId: string, days = 14) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.getWorkspaceStats(days))
      : apiRequest<WorkspaceStatsOut>(
          `/workspaces/${workspaceId}/runs/stats?days=${days}`,
          token
        ),

  listNotificationDestinations: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listNotificationDestinations())
      : apiRequest<NotificationDestinationOut[]>(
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
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.createNotificationDestination(payload))
      : apiRequest<NotificationDestinationOut>(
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
    token === DEMO_TOKEN
      ? Promise.resolve().then(() =>
          demoStore.toggleNotificationDestination(destinationId, isEnabled)
        )
      : apiRequest<NotificationDestinationOut>(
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
    token === DEMO_TOKEN
      ? Promise.resolve({ status: "sent (demo simulated)" })
      : apiRequest<{ status: string }>(
          `/workspaces/${workspaceId}/notifications/${destinationId}/test`,
          token,
          { method: "POST" }
        ),

  deleteNotificationDestination: (
    token: string,
    workspaceId: string,
    destinationId: string
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.deleteNotificationDestination(destinationId))
      : apiRequest<void>(
          `/workspaces/${workspaceId}/notifications/${destinationId}`,
          token,
          { method: "DELETE" }
        ),

  listSupportedProviders: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listSupportedProviders())
      : apiRequest<SupportedProviderOut[]>(
          `/workspaces/${workspaceId}/integrations/supported`,
          token
        ),

  listIntegrations: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listIntegrations())
      : apiRequest<ProviderConnectionOut[]>(
          `/workspaces/${workspaceId}/integrations`,
          token
        ),

  connectIntegration: (
    token: string,
    workspaceId: string,
    payload: { provider: string; api_token: string; display_name?: string }
  ) =>
    token === DEMO_TOKEN
      ? Promise.reject(new Error("Demo mode: sign in with Google to connect providers."))
      : apiRequest<ProviderConnectResponse>(
          `/workspaces/${workspaceId}/integrations`,
          token,
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        ),

  syncIntegration: (
    token: string,
    workspaceId: string,
    connectionId: string
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listServices())
      : apiRequest<MonitoredServiceOut[]>(
          `/workspaces/${workspaceId}/integrations/${connectionId}/sync`,
          token,
          { method: "POST" }
        ),

  deleteIntegration: (
    token: string,
    workspaceId: string,
    connectionId: string
  ) =>
    token === DEMO_TOKEN
      ? Promise.reject(new Error("Demo mode: sign in with Google to disconnect providers."))
      : apiRequest<void>(
          `/workspaces/${workspaceId}/integrations/${connectionId}`,
          token,
          { method: "DELETE" }
        ),

  listServices: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve(demoStore.listServices())
      : apiRequest<MonitoredServiceOut[]>(
          `/workspaces/${workspaceId}/services`,
          token
        ),

  toggleServiceMonitoring: (
    token: string,
    workspaceId: string,
    serviceId: string,
    monitoringEnabled: boolean
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() =>
          demoStore.toggleServiceMonitoring(serviceId, monitoringEnabled)
        )
      : apiRequest<MonitoredServiceOut>(
          `/workspaces/${workspaceId}/services/${serviceId}`,
          token,
          {
            method: "PATCH",
            body: JSON.stringify({ monitoring_enabled: monitoringEnabled }),
          }
        ),

  listDeployments: (
    token: string,
    workspaceId: string,
    params?: { status?: string; provider?: string }
  ) => {
    if (token === DEMO_TOKEN) {
      return Promise.resolve(demoStore.listDeployments(params));
    }
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.provider) qs.set("provider", params.provider);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<DeploymentOut[]>(
      `/workspaces/${workspaceId}/deployments${suffix}`,
      token
    );
  },

  syncDeployments: (token: string, workspaceId: string) =>
    token === DEMO_TOKEN
      ? Promise.resolve({ synced_deployments: 4, triggered_investigations: 0 })
      : apiRequest<SyncDeploymentsResponse>(
          `/workspaces/${workspaceId}/deployments/sync`,
          token,
          { method: "POST" }
        ),

  getDeploymentDetail: (
    token: string,
    workspaceId: string,
    deploymentId: string
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() => demoStore.getDeploymentDetail(deploymentId))
      : apiRequest<DeploymentDetailOut>(
          `/workspaces/${workspaceId}/deployments/${deploymentId}`,
          token
        ),

  triggerDeploymentInvestigation: (
    token: string,
    workspaceId: string,
    deploymentId: string
  ) =>
    token === DEMO_TOKEN
      ? Promise.resolve().then(() =>
          demoStore.triggerDeploymentInvestigation(deploymentId)
        )
      : apiRequest<IncidentOut>(
          `/workspaces/${workspaceId}/deployments/${deploymentId}/investigate`,
          token,
          { method: "POST" }
        ),
};
