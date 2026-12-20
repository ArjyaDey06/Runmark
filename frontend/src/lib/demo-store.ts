import type {
  AuthSessionResponse,
  CategoryStat,
  DailyRunStat,
  DeploymentDetailOut,
  DeploymentOut,
  GitHubInstallationOut,
  IncidentListItemOut,
  IncidentOut,
  InviteCreateResponse,
  MonitoredServiceOut,
  NotificationChannelType,
  NotificationDestinationOut,
  ProviderConnectionOut,
  RepositoryOut,
  SupportedProviderOut,
  SyncReposResponse,
  UserOut,
  WorkflowRunDetailOut,
  WorkflowRunSummaryOut,
  WorkspaceMemberOut,
  WorkspaceRole,
  WorkspaceStatsOut,
  WorkspaceSummary,
} from "./api";

export const DEMO_TOKEN = "__runmark_demo_token__";
export const DEMO_STORAGE_KEY = "runmark_demo_mode";

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgo(days: number, extraHours = 0): string {
  return new Date(Date.now() - (days * 24 + extraHours) * 3600 * 1000).toISOString();
}

function dateKeyDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 24 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

const DEMO_WORKSPACE_ID = "demo-ws-acme-0001";
const DEMO_USER_ID = "demo-user-alex-0001";
const DEMO_INSTALL_ID = "demo-gh-inst-0001";

export const DEMO_USER: UserOut = {
  id: DEMO_USER_ID,
  email: "alex@acme-eng.dev",
  full_name: "Alex Rivera",
  avatar_url: null,
  is_active: true,
  created_at: daysAgo(45),
};

export const DEMO_WORKSPACE: WorkspaceSummary = {
  id: DEMO_WORKSPACE_ID,
  name: "Acme Engineering (Demo)",
  slug: "acme-engineering-demo",
  is_personal: false,
  role: "owner",
  created_at: daysAgo(45),
};

const INITIAL_INSTALLATIONS: GitHubInstallationOut[] = [
  {
    id: DEMO_INSTALL_ID,
    workspace_id: DEMO_WORKSPACE_ID,
    installation_id: 90421881,
    account_login: "acme-eng",
    account_type: "Organization",
    created_at: daysAgo(40),
  },
];

const INITIAL_REPOS: RepositoryOut[] = [
  {
    id: "demo-repo-checkout",
    workspace_id: DEMO_WORKSPACE_ID,
    installation_id: DEMO_INSTALL_ID,
    github_repo_id: 800101,
    owner: "acme-eng",
    name: "checkout-api",
    full_name: "acme-eng/checkout-api",
    default_branch: "main",
    is_private: true,
    monitoring_enabled: true,
    created_at: daysAgo(40),
  },
  {
    id: "demo-repo-web",
    workspace_id: DEMO_WORKSPACE_ID,
    installation_id: DEMO_INSTALL_ID,
    github_repo_id: 800102,
    owner: "acme-eng",
    name: "web-storefront",
    full_name: "acme-eng/web-storefront",
    default_branch: "main",
    is_private: true,
    monitoring_enabled: true,
    created_at: daysAgo(38),
  },
  {
    id: "demo-repo-worker",
    workspace_id: DEMO_WORKSPACE_ID,
    installation_id: DEMO_INSTALL_ID,
    github_repo_id: 800103,
    owner: "acme-eng",
    name: "ml-worker",
    full_name: "acme-eng/ml-worker",
    default_branch: "main",
    is_private: true,
    monitoring_enabled: true,
    created_at: daysAgo(30),
  },
  {
    id: "demo-repo-docs",
    workspace_id: DEMO_WORKSPACE_ID,
    installation_id: DEMO_INSTALL_ID,
    github_repo_id: 800104,
    owner: "acme-eng",
    name: "docs-site",
    full_name: "acme-eng/docs-site",
    default_branch: "main",
    is_private: false,
    monitoring_enabled: false,
    created_at: daysAgo(25),
  },
];

const INITIAL_RUNS: WorkflowRunDetailOut[] = [
  {
    id: "demo-run-101",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-checkout",
    repository_full_name: "acme-eng/checkout-api",
    github_run_id: 51000101,
    workflow_name: "API Tests",
    run_number: 41,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "failure",
    head_branch: "main",
    head_sha: "31d62f86e4794cb81a7edb13109b215447b885e4",
    commit_message: "Refactor payment intent validation",
    actor_login: "alexrivera",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: hoursAgo(1.2),
    completed_at: hoursAgo(1.1),
    created_at: hoursAgo(1.2),
    jobs: [
      {
        id: "demo-job-101a",
        github_job_id: 91000101,
        name: "pytest-suite",
        status: "completed",
        conclusion: "failure",
        failed_steps: [
          { number: 4, name: "Run checkout integration tests", conclusion: "failure" },
        ],
        html_url: "https://github.com/ArjyaDey06/Runmark",
        started_at: hoursAgo(1.2),
        completed_at: hoursAgo(1.1),
      },
    ],
  },
  {
    id: "demo-run-102",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-web",
    repository_full_name: "acme-eng/web-storefront",
    github_run_id: 51000102,
    workflow_name: "Build & Typecheck",
    run_number: 118,
    run_attempt: 1,
    event: "pull_request",
    status: "completed",
    conclusion: "success",
    head_branch: "feat/cart-drawer",
    head_sha: "8b92c41a0e3d49c29f11a44b2f0e9123a8c74102",
    commit_message: "Add responsive cart drawer",
    actor_login: "priyanair",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: hoursAgo(3),
    completed_at: hoursAgo(2.9),
    created_at: hoursAgo(3),
    jobs: [
      {
        id: "demo-job-102a",
        github_job_id: 91000102,
        name: "next-build",
        status: "completed",
        conclusion: "success",
        failed_steps: null,
        html_url: "https://github.com/ArjyaDey06/Runmark",
        started_at: hoursAgo(3),
        completed_at: hoursAgo(2.9),
      },
    ],
  },
  {
    id: "demo-run-103",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-checkout",
    repository_full_name: "acme-eng/checkout-api",
    github_run_id: 51000103,
    workflow_name: "Env Check",
    run_number: 40,
    run_attempt: 1,
    event: "workflow_dispatch",
    status: "completed",
    conclusion: "failure",
    head_branch: "main",
    head_sha: "49c1a728d30e482bb2d31f92a64f881e70933b11",
    commit_message: "Add Stripe webhook signature verification",
    actor_login: "samchen",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: hoursAgo(8),
    completed_at: hoursAgo(7.9),
    created_at: hoursAgo(8),
    jobs: [
      {
        id: "demo-job-103a",
        github_job_id: 91000103,
        name: "config",
        status: "completed",
        conclusion: "failure",
        failed_steps: [
          { number: 3, name: "Verify required secrets", conclusion: "failure" },
        ],
        html_url: "https://github.com/ArjyaDey06/Runmark",
        started_at: hoursAgo(8),
        completed_at: hoursAgo(7.9),
      },
    ],
  },
  {
    id: "demo-run-104",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-worker",
    repository_full_name: "acme-eng/ml-worker",
    github_run_id: 51000104,
    workflow_name: "Docker Image & Unit Tests",
    run_number: 67,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "failure",
    head_branch: "chore/bump-pydantic",
    head_sha: "77a3f190c8214ea5b4c210f3a9d221849982c011",
    commit_message: "Migrate settings loader to pydantic v2",
    actor_login: "alexrivera",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(1, 4),
    completed_at: daysAgo(1, 3.8),
    created_at: daysAgo(1, 4),
    jobs: [
      {
        id: "demo-job-104a",
        github_job_id: 91000104,
        name: "unit-tests",
        status: "completed",
        conclusion: "failure",
        failed_steps: [
          { number: 5, name: "Run worker tests", conclusion: "failure" },
        ],
        html_url: "https://github.com/ArjyaDey06/Runmark",
        started_at: daysAgo(1, 4),
        completed_at: daysAgo(1, 3.8),
      },
    ],
  },
  {
    id: "demo-run-105",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-web",
    repository_full_name: "acme-eng/web-storefront",
    github_run_id: 51000105,
    workflow_name: "Playwright E2E",
    run_number: 117,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "failure",
    head_branch: "main",
    head_sha: "a12bc90377e14fa8812d9308ce4021aa5501f932",
    commit_message: "Update hero banner timing",
    actor_login: "priyanair",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(2, 2),
    completed_at: daysAgo(2, 1.8),
    created_at: daysAgo(2, 2),
    jobs: [
      {
        id: "demo-job-105a",
        github_job_id: 91000105,
        name: "e2e-chromium",
        status: "completed",
        conclusion: "failure",
        failed_steps: [{ number: 6, name: "Run Playwright", conclusion: "failure" }],
        html_url: "https://github.com/ArjyaDey06/Runmark",
        started_at: daysAgo(2, 2),
        completed_at: daysAgo(2, 1.8),
      },
    ],
  },
  {
    id: "demo-run-106",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-checkout",
    repository_full_name: "acme-eng/checkout-api",
    github_run_id: 51000106,
    workflow_name: "API Tests",
    run_number: 39,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "success",
    head_branch: "main",
    head_sha: "11f0e283b7224d82a901c22d4a928011bc8e0012",
    commit_message: "Add idempotency key header validation",
    actor_login: "alexrivera",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(2, 7),
    completed_at: daysAgo(2, 6.9),
    created_at: daysAgo(2, 7),
    jobs: [],
  },
  {
    id: "demo-run-107",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-worker",
    repository_full_name: "acme-eng/ml-worker",
    github_run_id: 51000107,
    workflow_name: "Docker Image & Unit Tests",
    run_number: 66,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "success",
    head_branch: "main",
    head_sha: "f48d291a03c1428eb0a88b92e1a10042c72a3019",
    commit_message: "Cache model tokenizer weights",
    actor_login: "samchen",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(3, 5),
    completed_at: daysAgo(3, 4.9),
    created_at: daysAgo(3, 5),
    jobs: [],
  },
  {
    id: "demo-run-108",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-web",
    repository_full_name: "acme-eng/web-storefront",
    github_run_id: 51000108,
    workflow_name: "Build & Typecheck",
    run_number: 116,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "success",
    head_branch: "main",
    head_sha: "08d72a1c9221469bb882e0a2f1d77381e0449200",
    commit_message: "Fix currency formatting on JPY locale",
    actor_login: "priyanair",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(4, 3),
    completed_at: daysAgo(4, 2.9),
    created_at: daysAgo(4, 3),
    jobs: [],
  },
  {
    id: "demo-run-109",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-checkout",
    repository_full_name: "acme-eng/checkout-api",
    github_run_id: 51000109,
    workflow_name: "API Tests",
    run_number: 38,
    run_attempt: 1,
    event: "pull_request",
    status: "completed",
    conclusion: "success",
    head_branch: "fix/tax-rounding",
    head_sha: "92c8a31d00e24b1ea942f018b3c17788a0123d44",
    commit_message: "Round tax cents half-up",
    actor_login: "alexrivera",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(6, 1),
    completed_at: daysAgo(6, 0.9),
    created_at: daysAgo(6, 1),
    jobs: [],
  },
  {
    id: "demo-run-110",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-worker",
    repository_full_name: "acme-eng/ml-worker",
    github_run_id: 51000110,
    workflow_name: "Docker Image & Unit Tests",
    run_number: 65,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "success",
    head_branch: "main",
    head_sha: "3a71e002d91c4820a31f82c100d9e4120089a11b",
    commit_message: "Pin numpy<2.0 in requirements",
    actor_login: "samchen",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(8, 2),
    completed_at: daysAgo(8, 1.9),
    created_at: daysAgo(8, 2),
    jobs: [],
  },
  {
    id: "demo-run-111",
    workspace_id: DEMO_WORKSPACE_ID,
    repository_id: "demo-repo-web",
    repository_full_name: "acme-eng/web-storefront",
    github_run_id: 51000111,
    workflow_name: "Build & Typecheck",
    run_number: 115,
    run_attempt: 1,
    event: "push",
    status: "completed",
    conclusion: "success",
    head_branch: "main",
    head_sha: "c8021a77e1294f2ba7719c3e2a00112b918c7710",
    commit_message: "Upgrade Next.js to 15.2",
    actor_login: "priyanair",
    html_url: "https://github.com/ArjyaDey06/Runmark",
    started_at: daysAgo(10, 4),
    completed_at: daysAgo(10, 3.9),
    created_at: daysAgo(10, 4),
    jobs: [],
  },
];

const INITIAL_INCIDENTS: IncidentListItemOut[] = [
  {
    id: "demo-inc-101",
    workspace_id: DEMO_WORKSPACE_ID,
    source_type: "workflow_run",
    source_id: "demo-run-101",
    status: "completed",
    category: "code_regression",
    summary:
      "Checkout integration test failed because POST /api/v1/checkout returned HTTP 500 instead of 200.",
    root_cause:
      "In test_checkout (tests/test_checkout.py), the endpoint returned status_code = 500 during payment intent validation, triggering AssertionError: Checkout API failed with HTTP 500.",
    next_action:
      "Inspect the payment intent validation handler in app/api/v1/checkout.py for unhandled exceptions when discount_code is omitted.",
    confidence: 0.92,
    provider: "groq",
    model_name: "openai/gpt-oss-120b",
    error_message: null,
    created_at: hoursAgo(1.08),
    updated_at: hoursAgo(1.08),
    repository_full_name: "acme-eng/checkout-api",
    workflow_name: "API Tests",
    run_number: 41,
    html_url: "https://github.com/ArjyaDey06/Runmark",
    citations: [
      {
        id: "demo-cit-101a",
        source_type: "github_job_log",
        reference: "job:pytest-suite L34-L38",
        excerpt:
          "    resp = client.post('/api/v1/checkout')\n    status_code = resp.status_code  # 500\n>   assert status_code == 200\nE   AssertionError: Checkout API failed with HTTP 500",
        verified: true,
      },
    ],
  },
  {
    id: "demo-inc-103",
    workspace_id: DEMO_WORKSPACE_ID,
    source_type: "workflow_run",
    source_id: "demo-run-103",
    status: "completed",
    category: "config_or_env",
    summary:
      "Workflow failed because the required environment variable STRIPE_SECRET_KEY is not set.",
    root_cause:
      "The Python verification step attempted to read os.environ['STRIPE_SECRET_KEY'] and raised KeyError, indicating the secret was missing from the runner environment.",
    next_action:
      "Add STRIPE_SECRET_KEY to repository Settings -> Secrets -> Actions or pass a test stub in the workflow env block.",
    confidence: 0.95,
    provider: "groq",
    model_name: "openai/gpt-oss-120b",
    error_message: null,
    created_at: hoursAgo(7.85),
    updated_at: hoursAgo(7.85),
    repository_full_name: "acme-eng/checkout-api",
    workflow_name: "Env Check",
    run_number: 40,
    html_url: "https://github.com/ArjyaDey06/Runmark",
    citations: [
      {
        id: "demo-cit-103a",
        source_type: "github_job_log",
        reference: "job:config L39-L44",
        excerpt:
          "Traceback (most recent call last):\n  File \"<string>\", line 3, in <module>\n    key = os.environ['STRIPE_SECRET_KEY']\nKeyError: 'STRIPE_SECRET_KEY'\n##[error]Process completed with exit code 1.",
        verified: true,
      },
    ],
  },
  {
    id: "demo-inc-104",
    workspace_id: DEMO_WORKSPACE_ID,
    source_type: "workflow_run",
    source_id: "demo-run-104",
    status: "completed",
    category: "dependency_or_build",
    summary:
      "Worker unit tests failed at import time because pydantic_settings is not installed.",
    root_cause:
      "Migrating BaseSettings to pydantic v2 requires the separate pydantic-settings package, which was not added to requirements.txt before running pytest.",
    next_action:
      "Add pydantic-settings>=2.0 to backend/requirements.txt and re-run the workflow.",
    confidence: 0.89,
    provider: "groq",
    model_name: "openai/gpt-oss-120b",
    error_message: null,
    created_at: daysAgo(1, 3.7),
    updated_at: daysAgo(1, 3.7),
    repository_full_name: "acme-eng/ml-worker",
    workflow_name: "Docker Image & Unit Tests",
    run_number: 67,
    html_url: "https://github.com/ArjyaDey06/Runmark",
    citations: [
      {
        id: "demo-cit-104a",
        source_type: "github_job_log",
        reference: "job:unit-tests L52-L55",
        excerpt:
          "from pydantic_settings import BaseSettings\nE   ModuleNotFoundError: No module named 'pydantic_settings'",
        verified: true,
      },
    ],
  },
  {
    id: "demo-inc-105",
    workspace_id: DEMO_WORKSPACE_ID,
    source_type: "workflow_run",
    source_id: "demo-run-105",
    status: "completed",
    category: "inconclusive",
    summary: "Insufficient verified log evidence to confirm root cause.",
    root_cause:
      "The model suggested a Playwright selector timeout on the hero CTA, but the quoted excerpt could not be matched verbatim against the fetched job logs (automatically downgraded to inconclusive).",
    next_action:
      "Inspect the raw GitHub Actions job logs directly or re-run with verbose Playwright reporter output.",
    confidence: 0.35,
    provider: "groq",
    model_name: "openai/gpt-oss-120b",
    error_message: null,
    created_at: daysAgo(2, 1.7),
    updated_at: daysAgo(2, 1.7),
    repository_full_name: "acme-eng/web-storefront",
    workflow_name: "Playwright E2E",
    run_number: 117,
    html_url: "https://github.com/ArjyaDey06/Runmark",
    citations: [
      {
        id: "demo-cit-105a",
        source_type: "github_job_log",
        reference: "job:e2e-chromium L88",
        excerpt: "TimeoutError: locator.click: Timeout 30000ms exceeded.",
        verified: false,
      },
    ],
  },
];

const INITIAL_MEMBERS: WorkspaceMemberOut[] = [
  {
    user_id: DEMO_USER_ID,
    email: "alex@acme-eng.dev",
    full_name: "Alex Rivera",
    avatar_url: null,
    role: "owner",
    joined_at: daysAgo(45),
  },
  {
    user_id: "demo-user-priya-0002",
    email: "priya@acme-eng.dev",
    full_name: "Priya Nair",
    avatar_url: null,
    role: "admin",
    joined_at: daysAgo(35),
  },
  {
    user_id: "demo-user-sam-0003",
    email: "sam@acme-eng.dev",
    full_name: "Sam Chen",
    avatar_url: null,
    role: "member",
    joined_at: daysAgo(20),
  },
];

const INITIAL_NOTIFICATIONS: NotificationDestinationOut[] = [
  {
    id: "demo-notif-email-1",
    workspace_id: DEMO_WORKSPACE_ID,
    name: "Engineering On-Call",
    channel_type: "email",
    target: "oncall@acme-eng.dev",
    is_enabled: true,
    created_at: daysAgo(30),
  },
  {
    id: "demo-notif-slack-1",
    workspace_id: DEMO_WORKSPACE_ID,
    name: "#ci-failures",
    channel_type: "slack_webhook",
    target: "https://hooks.slack.com/services/T000000/B000000/demo-webhook",
    is_enabled: true,
    created_at: daysAgo(22),
  },
];

const INITIAL_CONNECTIONS: ProviderConnectionOut[] = [
  {
    id: "demo-conn-vercel",
    workspace_id: DEMO_WORKSPACE_ID,
    provider: "vercel",
    display_name: "Vercel · acme-eng",
    external_account_id: "team_acme_01",
    is_active: true,
    last_synced_at: hoursAgo(0.4),
    created_at: daysAgo(20),
  },
  {
    id: "demo-conn-railway",
    workspace_id: DEMO_WORKSPACE_ID,
    provider: "railway",
    display_name: "Railway · acme-prod",
    external_account_id: "usr_acme_02",
    is_active: true,
    last_synced_at: hoursAgo(0.4),
    created_at: daysAgo(18),
  },
];

const INITIAL_SERVICES: MonitoredServiceOut[] = [
  {
    id: "demo-svc-web",
    workspace_id: DEMO_WORKSPACE_ID,
    connection_id: "demo-conn-vercel",
    provider: "vercel",
    external_service_id: "prj_web_storefront",
    name: "web-storefront",
    framework: "nextjs",
    production_url: "https://storefront.acme-eng.dev",
    repo_full_name: "acme-eng/web-storefront",
    monitoring_enabled: true,
    created_at: daysAgo(20),
  },
  {
    id: "demo-svc-api",
    workspace_id: DEMO_WORKSPACE_ID,
    connection_id: "demo-conn-railway",
    provider: "railway",
    external_service_id: "svc_checkout_api",
    name: "acme-prod / checkout-api",
    framework: "fastapi",
    production_url: "https://checkout-api.up.railway.app",
    repo_full_name: "acme-eng/checkout-api",
    monitoring_enabled: true,
    created_at: daysAgo(18),
  },
];

const INITIAL_DEPLOYMENTS: DeploymentDetailOut[] = [
  {
    id: "demo-dep-vercel-fail",
    workspace_id: DEMO_WORKSPACE_ID,
    service_id: "demo-svc-web",
    service_name: "web-storefront",
    provider: "vercel",
    external_deployment_id: "dpl_9x81a2c",
    status: "failed",
    environment: "production",
    branch: "main",
    commit_sha: "5d6191f88201aa9c310",
    commit_message: "Add installation linking to repos page",
    actor_login: "priyanair",
    deploy_url: "https://web-storefront-9x81a2c.vercel.app",
    inspector_url: "https://vercel.com",
    started_at: hoursAgo(2.2),
    completed_at: hoursAgo(2.1),
    created_at: hoursAgo(2.2),
    incident: {
      id: "demo-inc-dep-1",
      workspace_id: DEMO_WORKSPACE_ID,
      source_type: "deployment",
      source_id: "demo-dep-vercel-fail",
      status: "completed",
      category: "dependency_or_build",
      summary:
        "Next.js build failed on TypeScript check due to duplicate handleLinkExisting definition.",
      root_cause:
        "src/app/(dashboard)/repos/page.tsx declared async function handleLinkExisting twice, causing `next build` to exit with code 1.",
      next_action:
        "Remove the duplicate function implementation at line 191 in repos/page.tsx and redeploy.",
      confidence: 0.96,
      provider: "groq",
      model_name: "openai/gpt-oss-120b",
      error_message: null,
      created_at: hoursAgo(2.1),
      updated_at: hoursAgo(2.1),
      citations: [
        {
          id: "demo-cit-dep-1",
          source_type: "vercel_deploy_log",
          reference: "L18-L21",
          excerpt:
            "L18: ./src/app/(dashboard)/repos/page.tsx:132:18\nL19: Type error: Duplicate function implementation.\nL20: Error: Command \"npm run build\" exited with 1",
          verified: true,
        },
      ],
    },
  },
  {
    id: "demo-dep-railway-fail",
    workspace_id: DEMO_WORKSPACE_ID,
    service_id: "demo-svc-api",
    service_name: "acme-prod / checkout-api",
    provider: "railway",
    external_deployment_id: "rw_dep_7710b",
    status: "failed",
    environment: "production",
    branch: "main",
    commit_sha: "49c1a728d30e482bb2d",
    commit_message: "Switch worker queue to Upstash Redis",
    actor_login: "alexrivera",
    deploy_url: "https://checkout-api.up.railway.app",
    inspector_url: "https://railway.app",
    started_at: hoursAgo(5),
    completed_at: hoursAgo(4.9),
    created_at: hoursAgo(5),
    incident: {
      id: "demo-inc-dep-2",
      workspace_id: DEMO_WORKSPACE_ID,
      source_type: "deployment",
      source_id: "demo-dep-railway-fail",
      status: "completed",
      category: "config_or_env",
      summary:
        "Worker crashed on boot because REDIS_URL defaulted to localhost:6379.",
      root_cause:
        "The worker service started without REDIS_URL configured in Railway Variables, causing ConnectionError on 127.0.0.1:6379.",
      next_action:
        "Copy REDIS_URL (Upstash rediss:// URL) to the worker service variables and redeploy.",
      confidence: 0.94,
      provider: "groq",
      model_name: "openai/gpt-oss-120b",
      error_message: null,
      created_at: hoursAgo(4.9),
      updated_at: hoursAgo(4.9),
      citations: [
        {
          id: "demo-cit-dep-2",
          source_type: "railway_deploy_log",
          reference: "L42-L44",
          excerpt:
            "L42: redis.exceptions.ConnectionError: Error Multiple exceptions: [Errno 111] Connect call failed ('127.0.0.1', 6379) connecting to localhost:6379.",
          verified: true,
        },
      ],
    },
  },
  {
    id: "demo-dep-vercel-ok",
    workspace_id: DEMO_WORKSPACE_ID,
    service_id: "demo-svc-web",
    service_name: "web-storefront",
    provider: "vercel",
    external_deployment_id: "dpl_9x81b99",
    status: "ready",
    environment: "production",
    branch: "main",
    commit_sha: "5d0469511820aa0c119",
    commit_message: "Remove duplicate handleLinkExisting in repos page",
    actor_login: "priyanair",
    deploy_url: "https://storefront.acme-eng.dev",
    inspector_url: "https://vercel.com",
    started_at: hoursAgo(1.5),
    completed_at: hoursAgo(1.4),
    created_at: hoursAgo(1.5),
    incident: null,
  },
];

type DemoListener = () => void;

class DemoStore {
  private installations: GitHubInstallationOut[] = structuredClone(INITIAL_INSTALLATIONS);
  private repos: RepositoryOut[] = structuredClone(INITIAL_REPOS);
  private runs: WorkflowRunDetailOut[] = structuredClone(INITIAL_RUNS);
  private incidents: IncidentListItemOut[] = structuredClone(INITIAL_INCIDENTS);
  private members: WorkspaceMemberOut[] = structuredClone(INITIAL_MEMBERS);
  private notifications: NotificationDestinationOut[] = structuredClone(INITIAL_NOTIFICATIONS);
  private connections: ProviderConnectionOut[] = structuredClone(INITIAL_CONNECTIONS);
  private services: MonitoredServiceOut[] = structuredClone(INITIAL_SERVICES);
  private deployments: DeploymentDetailOut[] = structuredClone(INITIAL_DEPLOYMENTS);
  private listeners = new Set<DemoListener>();
  private simCounter = 42;

  subscribe(listener: DemoListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  reset() {
    this.installations = structuredClone(INITIAL_INSTALLATIONS);
    this.repos = structuredClone(INITIAL_REPOS);
    this.runs = structuredClone(INITIAL_RUNS);
    this.incidents = structuredClone(INITIAL_INCIDENTS);
    this.members = structuredClone(INITIAL_MEMBERS);
    this.notifications = structuredClone(INITIAL_NOTIFICATIONS);
    this.connections = structuredClone(INITIAL_CONNECTIONS);
    this.services = structuredClone(INITIAL_SERVICES);
    this.deployments = structuredClone(INITIAL_DEPLOYMENTS);
    this.simCounter = 42;
    this.emit();
  }

  /** Spawns a simulated failed CI run + verified AI incident for live demos. */
  simulateFailedRun(): { runId: string; incidentId: string } {
    const runNum = this.simCounter++;
    const now = new Date().toISOString();
    const runId = `demo-run-sim-${runNum}`;
    const incId = `demo-inc-sim-${runNum}`;

    const newRun: WorkflowRunDetailOut = {
      id: runId,
      workspace_id: DEMO_WORKSPACE_ID,
      repository_id: "demo-repo-checkout",
      repository_full_name: "acme-eng/checkout-api",
      github_run_id: 51001000 + runNum,
      workflow_name: "Webhook Signature Suite",
      run_number: runNum,
      run_attempt: 1,
      event: "push",
      status: "completed",
      conclusion: "failure",
      head_branch: "main",
      head_sha: "e7b490c112a840d58a3c92e101f44b9022e19001",
      commit_message: "Tighten Redis lock TTL on webhook handler",
      actor_login: "alexrivera",
      html_url: "https://github.com/ArjyaDey06/Runmark",
      started_at: now,
      completed_at: now,
      created_at: now,
      jobs: [
        {
          id: `demo-job-sim-${runNum}`,
          github_job_id: 91001000 + runNum,
          name: "integration-tests",
          status: "completed",
          conclusion: "failure",
          failed_steps: [
            { number: 4, name: "Run webhook concurrency tests", conclusion: "failure" },
          ],
          html_url: "https://github.com/ArjyaDey06/Runmark",
          started_at: now,
          completed_at: now,
        },
      ],
    };

    const newIncident: IncidentListItemOut = {
      id: incId,
      workspace_id: DEMO_WORKSPACE_ID,
      source_type: "workflow_run",
      source_id: runId,
      status: "completed",
      category: "code_regression",
      summary:
        "Simulated failure: Redis connection pool exhausted during concurrent webhook test.",
      root_cause:
        "test_concurrent_webhook_delivery raised redis.exceptions.ConnectionError: Too many connections after setting max_connections=2 in the test fixture.",
      next_action:
        "Increase max_connections in tests/conftest.py or close the async Redis client in the fixture teardown.",
      confidence: 0.94,
      provider: "groq",
      model_name: "openai/gpt-oss-120b",
      error_message: null,
      created_at: now,
      updated_at: now,
      repository_full_name: "acme-eng/checkout-api",
      workflow_name: "Webhook Signature Suite",
      run_number: runNum,
      html_url: "https://github.com/ArjyaDey06/Runmark",
      citations: [
        {
          id: `demo-cit-sim-${runNum}`,
          source_type: "github_job_log",
          reference: "job:integration-tests L61-L64",
          excerpt:
            "    await pool.ping()\nE   redis.exceptions.ConnectionError: Too many connections\n##[error]Process completed with exit code 1.",
          verified: true,
        },
      ],
    };

    this.runs = [newRun, ...this.runs];
    this.incidents = [newIncident, ...this.incidents];
    this.emit();
    return { runId, incidentId: incId };
  }

  getSession(): AuthSessionResponse {
    return { user: DEMO_USER, workspaces: [DEMO_WORKSPACE] };
  }

  listWorkspaces(): WorkspaceSummary[] {
    return [DEMO_WORKSPACE];
  }

  listMembers(): WorkspaceMemberOut[] {
    return this.members;
  }

  listInstallations(): GitHubInstallationOut[] {
    return this.installations;
  }

  listRepositories(): RepositoryOut[] {
    return this.repos;
  }

  toggleRepositoryMonitoring(repoId: string, enabled: boolean): RepositoryOut {
    this.repos = this.repos.map((r) =>
      r.id === repoId ? { ...r, monitoring_enabled: enabled } : r
    );
    const updated = this.repos.find((r) => r.id === repoId);
    if (!updated) throw new Error("Repository not found");
    this.emit();
    return updated;
  }

  bulkToggleMonitoring(enabled: boolean): RepositoryOut[] {
    this.repos = this.repos.map((r) => ({ ...r, monitoring_enabled: enabled }));
    this.emit();
    return this.repos;
  }

  deleteRepository(repoId: string): void {
    this.repos = this.repos.filter((r) => r.id !== repoId);
    this.emit();
  }

  syncInstallation(): SyncReposResponse {
    return {
      installation: this.installations[0],
      synced_count: this.repos.length,
      repositories: this.repos,
    };
  }

  listRuns(params?: { conclusion?: string; repositoryId?: string }): WorkflowRunSummaryOut[] {
    return this.runs.filter((r) => {
      if (params?.conclusion && r.conclusion !== params.conclusion) return false;
      if (params?.repositoryId && r.repository_id !== params.repositoryId) return false;
      return true;
    });
  }

  getRunDetail(runId: string): WorkflowRunDetailOut {
    const run = this.runs.find((r) => r.id === runId);
    if (!run) throw new Error("Workflow run not found");
    return run;
  }

  listIncidents(): IncidentListItemOut[] {
    return this.incidents;
  }

  getIncidentDetail(incidentId: string): IncidentListItemOut {
    const inc = this.incidents.find((i) => i.id === incidentId);
    if (!inc) throw new Error("Incident not found");
    return inc;
  }

  getRunIncident(runId: string): IncidentOut | null {
    return this.incidents.find((i) => i.source_id === runId) ?? null;
  }

  triggerRunInvestigation(runId: string): IncidentOut {
    const existing = this.incidents.find((i) => i.source_id === runId);
    if (existing) return existing;
    const run = this.getRunDetail(runId);
    const now = new Date().toISOString();
    const created: IncidentListItemOut = {
      id: `demo-inc-${runId}`,
      workspace_id: DEMO_WORKSPACE_ID,
      source_type: "workflow_run",
      source_id: runId,
      status: "completed",
      category: "code_regression",
      summary: `Re-investigated ${run.workflow_name} #${run.run_number}.`,
      root_cause: "No new failure signatures found in the archived job logs.",
      next_action: "Review the latest commit diff on GitHub.",
      confidence: 0.85,
      provider: "groq",
      model_name: "openai/gpt-oss-120b",
      error_message: null,
      created_at: now,
      updated_at: now,
      repository_full_name: run.repository_full_name,
      workflow_name: run.workflow_name,
      run_number: run.run_number,
      html_url: run.html_url,
      citations: [],
    };
    this.incidents = [created, ...this.incidents];
    this.emit();
    return created;
  }

  getWorkspaceStats(days = 14): WorkspaceStatsOut {
    const total_runs = this.runs.length;
    const passed_runs = this.runs.filter((r) => r.conclusion === "success").length;
    const failed_runs = this.runs.filter((r) => r.conclusion === "failure").length;
    const completed = passed_runs + failed_runs;
    const pass_rate = completed > 0 ? Math.round((passed_runs / completed) * 100) : null;

    const bucketMap = new Map<string, { passed: number; failed: number }>();
    for (let i = days - 1; i >= 0; i--) {
      bucketMap.set(dateKeyDaysAgo(i), { passed: 0, failed: 0 });
    }
    for (const r of this.runs) {
      const key = (r.started_at || r.created_at).slice(0, 10);
      const bucket = bucketMap.get(key);
      if (!bucket) continue;
      if (r.conclusion === "success") bucket.passed += 1;
      else if (r.conclusion === "failure") bucket.failed += 1;
    }

    const daily_runs: DailyRunStat[] = Array.from(bucketMap.entries()).map(
      ([date, counts]) => ({
        date,
        passed: counts.passed,
        failed: counts.failed,
        total: counts.passed + counts.failed,
      })
    );

    const catCounts = new Map<string, number>();
    for (const inc of this.incidents) {
      const cat = inc.category || "unknown";
      catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
    }
    const incident_categories: CategoryStat[] = Array.from(catCounts.entries()).map(
      ([category, count]) => ({ category, count })
    );

    return {
      total_runs,
      passed_runs,
      failed_runs,
      pass_rate,
      total_incidents: this.incidents.length,
      daily_runs,
      incident_categories,
    };
  }

  listNotificationDestinations(): NotificationDestinationOut[] {
    return this.notifications;
  }

  createNotificationDestination(payload: {
    name: string;
    channel_type: NotificationChannelType;
    target: string;
  }): NotificationDestinationOut {
    const item: NotificationDestinationOut = {
      id: `demo-notif-${Date.now()}`,
      workspace_id: DEMO_WORKSPACE_ID,
      name: payload.name,
      channel_type: payload.channel_type,
      target: payload.target,
      is_enabled: true,
      created_at: new Date().toISOString(),
    };
    this.notifications = [item, ...this.notifications];
    this.emit();
    return item;
  }

  toggleNotificationDestination(
    destinationId: string,
    isEnabled: boolean
  ): NotificationDestinationOut {
    this.notifications = this.notifications.map((n) =>
      n.id === destinationId ? { ...n, is_enabled: isEnabled } : n
    );
    const updated = this.notifications.find((n) => n.id === destinationId);
    if (!updated) throw new Error("Destination not found");
    this.emit();
    return updated;
  }

  deleteNotificationDestination(destinationId: string): void {
    this.notifications = this.notifications.filter((n) => n.id !== destinationId);
    this.emit();
  }

  demoReadOnlyError(action: string): never {
    throw new Error(`Demo mode: sign in with Google to ${action}.`);
  }

  updateMemberRole(_userId: string, _role: WorkspaceRole): WorkspaceMemberOut {
    return this.demoReadOnlyError("manage team roles");
  }

  createInvite(): InviteCreateResponse {
    return this.demoReadOnlyError("invite team members");
  }

  listSupportedProviders(): SupportedProviderOut[] {
    return [
      { id: "vercel", name: "Vercel" },
      { id: "railway", name: "Railway" },
    ];
  }

  listIntegrations(): ProviderConnectionOut[] {
    return this.connections;
  }

  listServices(): MonitoredServiceOut[] {
    return this.services;
  }

  toggleServiceMonitoring(
    serviceId: string,
    monitoringEnabled: boolean
  ): MonitoredServiceOut {
    this.services = this.services.map((s) =>
      s.id === serviceId ? { ...s, monitoring_enabled: monitoringEnabled } : s
    );
    const updated = this.services.find((s) => s.id === serviceId);
    if (!updated) throw new Error("Service not found");
    this.emit();
    return updated;
  }

  listDeployments(params?: { status?: string; provider?: string }): DeploymentOut[] {
    return this.deployments.filter((d) => {
      if (params?.status && d.status !== params.status) return false;
      if (params?.provider && d.provider !== params.provider) return false;
      return true;
    });
  }

  getDeploymentDetail(deploymentId: string): DeploymentDetailOut {
    const dep = this.deployments.find((d) => d.id === deploymentId);
    if (!dep) throw new Error("Deployment not found");
    return dep;
  }

  triggerDeploymentInvestigation(deploymentId: string): IncidentOut {
    const dep = this.getDeploymentDetail(deploymentId);
    if (dep.incident) return dep.incident;
    const now = new Date().toISOString();
    const inc: IncidentOut = {
      id: `demo-inc-${deploymentId}`,
      workspace_id: DEMO_WORKSPACE_ID,
      source_type: "deployment",
      source_id: deploymentId,
      status: "completed",
      category: "dependency_or_build",
      summary: `Re-investigated ${dep.service_name} (${dep.provider}).`,
      root_cause: "No build or runtime errors detected in the latest deployment logs.",
      next_action: "Check live endpoint health.",
      confidence: 0.88,
      provider: "groq",
      model_name: "openai/gpt-oss-120b",
      error_message: null,
      created_at: now,
      updated_at: now,
      citations: [],
    };
    dep.incident = inc;
    this.emit();
    return inc;
  }
}

export const demoStore = new DemoStore();
