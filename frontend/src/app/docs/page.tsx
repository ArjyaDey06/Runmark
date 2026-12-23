"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Moon,
  Play,
  Sun,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";

const REPO_URL = "https://github.com/ArjyaDey06/Runmark";
const THEME_STORAGE_KEY = "runmark_landing_theme";

const STEPS = [
  { id: "need", num: "01", label: "What you need" },
  { id: "start", num: "02", label: "Start it locally" },
  { id: "sign-in", num: "03", label: "Sign in & workspaces" },
  { id: "providers", num: "04", label: "Connect providers" },
  { id: "investigator", num: "05", label: "AI investigator" },
  { id: "break", num: "06", label: "Trigger a failure" },
  { id: "alerts", num: "07", label: "Alerts & notifications" },
  { id: "production", num: "08", label: "Deploy to production" },
] as const;

function CodeBlock({
  label,
  code,
  isDark,
}: {
  label: string;
  code: string;
  isDark: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border ${
        isDark ? "border-white/10 bg-[#141311]" : "border-[#e6e1d7] bg-white"
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-4 py-2 ${
          isDark
            ? "border-white/10 bg-[#1b1815]"
            : "border-[#e6e1d7] bg-[#faf8f5]"
        }`}
      >
        <span
          className={`font-mono text-[11px] uppercase tracking-wider ${
            isDark ? "text-[#a39b8e]" : "text-[#6b655c]"
          }`}
        >
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy"
          title="Copy"
          className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors cursor-pointer ${
            isDark
              ? "border-white/10 bg-[#141311] text-[#a39b8e] hover:text-[#f4f0e8]"
              : "border-[#ded8cc] bg-white text-[#6b655c] hover:text-[#181715]"
          }`}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#eb6a4d]" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
      <pre
        className={`overflow-x-auto p-4 font-mono text-[12px] leading-6 ${
          isDark ? "text-[#e5dfd4]" : "text-[#181715]"
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function DocsPage() {
  const router = useRouter();
  const { enterDemo } = useAuth();
  const [isDark, setIsDark] = useState(true);
  const [activeStep, setActiveStep] = useState<string>("need");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light") setIsDark(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("runmark-dark", isDark);
    return () => {
      document.documentElement.classList.remove("runmark-dark");
    };
  }, [isDark]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveStep(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0.05 }
    );

    STEPS.forEach((step) => {
      const el = document.getElementById(step.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  function toggleTheme() {
    setIsDark((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      }
      return next;
    });
  }

  function handleDemo() {
    enterDemo();
    router.push("/incidents");
  }

  const bgPage = isDark
    ? "bg-[#0d0c0b] text-[#f4f0e8]"
    : "bg-[#faf8f5] text-[#181715]";
  const borderCol = isDark ? "border-white/10" : "border-[#e6e1d7]";
  const cardBg = isDark ? "bg-[#151311]" : "bg-white";
  const mutedText = isDark ? "text-[#a39b8e]" : "text-[#6b655c]";
  const subtleText = isDark ? "text-[#7a7367]" : "text-[#8c8579]";
  const coralText = isDark ? "text-[#eb6a4d]" : "text-[#d95338]";
  const primaryBtn = isDark
    ? "bg-[#eb6a4d] text-[#0d0c0b] hover:bg-[#f07b60]"
    : "bg-[#181715] text-[#faf8f5] hover:bg-[#2c2a26]";
  const secondaryBtn = isDark
    ? "border-white/15 bg-[#161412] text-[#f4f0e8] hover:bg-[#1e1b18]"
    : "border-[#ded8cc] bg-white text-[#181715] hover:bg-[#f4f0e8]";
  const inlineCode = isDark
    ? "rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12px] text-[#f4f0e8]"
    : "rounded bg-[#ece7dd] px-1.5 py-0.5 font-mono text-[12px] text-[#181715]";

  return (
    <div
      className={`min-h-screen flex flex-col overflow-x-clip transition-colors duration-300 ${bgPage}`}
    >
      {/* Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300 ${borderCol} ${
          isDark ? "bg-[#0d0c0b]/85" : "bg-[#faf8f5]/85"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/runmark%20logo.svg"
              alt="Runmark"
              className="h-7 w-7 rounded-md object-contain"
            />
            <span className="text-sm font-semibold tracking-tight">runmark</span>
          </Link>

          <nav className={`hidden items-center gap-8 text-[13px] md:flex ${mutedText}`}>
            <Link href="/#how" className="hover:text-current transition-colors">
              How it works
            </Link>
            <Link href="/#why" className="hover:text-current transition-colors">
              Features
            </Link>
            <Link
              href="/#integrations"
              className="hover:text-current transition-colors"
            >
              Integrations
            </Link>
            <Link
              href="/docs"
              className={`font-medium ${
                isDark ? "text-[#f4f0e8]" : "text-[#181715]"
              }`}
            >
              Docs
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-current transition-colors"
            >
              GitHub <ArrowUpRight className="h-3 w-3" />
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Light mode" : "Dark mode"}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${secondaryBtn}`}
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-[#eb6a4d]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#5e5950]" />
              )}
            </button>
            <Link
              href="/login"
              className={`hidden sm:inline-flex px-3 py-1.5 text-xs font-medium transition-colors ${mutedText} hover:text-current`}
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={handleDemo}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${primaryBtn}`}
            >
              Try demo
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </header>

      {/* Docs Hero */}
      <section className={`border-b ${borderCol}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 md:py-16">
          <div className="max-w-2xl space-y-4">
            <p className={`font-mono text-[11px] uppercase tracking-widest ${subtleText}`}>
              DOCS / SELF-HOSTED &amp; CLOUD SETUP
            </p>
            <h1 className="text-4xl font-semibold leading-[1.03] tracking-[-0.035em] sm:text-5xl">
              Run it{" "}
              <span className={`font-serif-display font-normal italic ${coralText}`}>
                yourself.
              </span>
            </h1>
            <p className={`text-sm sm:text-base leading-relaxed ${mutedText}`}>
              Runmark runs as a FastAPI backend, an ARQ Redis worker, and a Next.js
              console. Connect your GitHub App, Vercel, Railway, and model key in
              about ten minutes, or explore the live demo right away.
            </p>
          </div>
        </div>
      </section>

      {/* Mobile & Tablet Sticky Step Bar */}
      <div
        className={`lg:hidden sticky top-14 z-30 border-b backdrop-blur-md ${borderCol} ${
          isDark ? "bg-[#0d0c0b]/90" : "bg-[#faf8f5]/90"
        }`}
      >
        <nav
          aria-label="Steps mobile"
          className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 no-scrollbar"
        >
          {STEPS.map((step) => {
            const active = activeStep === step.id;
            return (
              <a
                key={step.id}
                href={`#${step.id}`}
                onClick={() => setActiveStep(step.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? isDark
                      ? "border-[#eb6a4d]/50 bg-[#eb6a4d]/15 text-[#f4f0e8]"
                      : "border-[#d95338]/50 bg-[#d95338]/10 text-[#181715]"
                    : `${borderCol} ${mutedText}`
                }`}
              >
                <span className="font-mono text-[10px] opacity-75">
                  {step.num}
                </span>
                <span>{step.label}</span>
              </a>
            );
          })}
        </nav>
      </div>

      {/* 2-Column Docs Body */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-8 md:py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Sticky Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
            <nav
              aria-label="Steps"
              className={`border-l pl-4 space-y-1 ${borderCol}`}
            >
              {STEPS.map((step) => {
                const active = activeStep === step.id;
                return (
                  <a
                    key={step.id}
                    href={`#${step.id}`}
                    onClick={() => setActiveStep(step.id)}
                    className={`relative flex items-center gap-3 py-2 text-xs transition-colors ${
                      active
                        ? isDark
                          ? "text-[#f4f0e8] font-medium"
                          : "text-[#181715] font-medium"
                        : `${mutedText} ${
                            isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                          }`
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[17px] top-1.5 bottom-1.5 w-[2px] rounded-full ${
                          isDark ? "bg-[#eb6a4d]" : "bg-[#d95338]"
                        }`}
                      />
                    )}
                    <span className={`font-mono text-[11px] ${subtleText}`}>
                      {step.num}
                    </span>
                    <span>{step.label}</span>
                  </a>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Column */}
          <div className="min-w-0 lg:col-span-9 divide-y divide-current/10">
            {/* 01 What you need */}
            <section id="need" className="scroll-mt-28 lg:scroll-mt-24 pb-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 01
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  What you need
                </h2>
              </div>

              <div className={`divide-y rounded-xl border ${borderCol} ${cardBg} ${isDark ? "divide-white/10" : "divide-[#e6e1d7]"}`}>
                {[
                  {
                    name: "Python 3.11+ & Node.js 20+",
                    desc: "To run the FastAPI API, ARQ worker, and Next.js dashboard",
                  },
                  {
                    name: "PostgreSQL & Redis",
                    desc: "Local Postgres + Redis, or managed Supabase / Upstash / Railway instances",
                  },
                  {
                    name: "Firebase Project",
                    desc: "Used for Google Sign-In authentication and workspace sessions",
                  },
                  {
                    name: "Groq API key or Ollama",
                    desc: "Free Groq key (default) or local Ollama for running the AI investigator",
                  },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-6 px-5 py-4"
                  >
                    <span className="text-sm font-medium">{item.name}</span>
                    <span className={`font-mono text-xs ${mutedText}`}>
                      {item.desc}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 02 Start it locally */}
            <section id="start" className="scroll-mt-28 lg:scroll-mt-24 py-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 02
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Start it locally
                </h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Clone the repository, install backend and frontend dependencies, run
                database migrations, and start the API server, ARQ background worker,
                and Next.js app.
              </p>

              <CodeBlock
                label="Terminal · Backend & Worker"
                isDark={isDark}
                code={`git clone ${REPO_URL}.git
cd Runmark/backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000`}
              />

              <CodeBlock
                label="Terminal · ARQ Worker & Frontend (separate terminals)"
                isDark={isDark}
                code={`# Terminal 2: investigation & ingestion worker
cd Runmark/backend && arq app.worker.WorkerSettings

# Terminal 3: Next.js console
cd Runmark/frontend && npm install && npm run dev`}
              />

              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Generate a random secret for{" "}
                <code className={inlineCode}>GITHUB_WEBHOOK_SECRET</code> before
                connecting live repositories:
              </p>

              <CodeBlock
                label="Terminal · Generate webhook secret"
                isDark={isDark}
                code={`python3 -c "import secrets; print(secrets.token_urlsafe(32))"`}
              />
            </section>

            {/* 03 Sign in & Workspaces */}
            <section id="sign-in" className="scroll-mt-28 lg:scroll-mt-24 py-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 03
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Sign in &amp; workspaces
                </h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Open{" "}
                <a
                  href="http://localhost:3000"
                  target="_blank"
                  rel="noreferrer"
                  className={`underline underline-offset-4 ${coralText}`}
                >
                  http://localhost:3000
                </a>{" "}
                and sign in with Google via Firebase Auth, or click{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Try the live demo
                </strong>{" "}
                to explore pre-seeded workflow failures and verified root-cause
                reports without configuring credentials.
              </p>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Each account includes a{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Personal Workspace
                </strong>{" "}
                and supports{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Team Workspaces
                </strong>{" "}
                with role-based access control (Owner, Admin, Member) for sharing
                integrations, incidents, and alert channels.
              </p>
            </section>

            {/* 04 Connect providers */}
            <section id="providers" className="scroll-mt-28 lg:scroll-mt-24 py-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 04
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Connect providers
                </h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Open{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Integrations
                </strong>{" "}
                in your workspace to link your GitHub repositories and deployment
                platforms. Runmark validates tokens on connect and verifies webhook
                payloads with HMAC-SHA256 signatures.
              </p>

              <div className={`divide-y rounded-xl border ${borderCol} ${cardBg} ${isDark ? "divide-white/10" : "divide-[#e6e1d7]"}`}>
                {[
                  {
                    name: "GitHub Actions",
                    linkLabel: "GitHub App & Webhook",
                    href: "https://github.com/settings/apps",
                    syncs: "Workflow runs, failed jobs, verbatim step logs, and commit diffs",
                  },
                  {
                    name: "Vercel",
                    linkLabel: "Access token",
                    href: "https://vercel.com/account/settings/tokens",
                    syncs: "Projects, deployments, build errors, and runtime logs",
                  },
                  {
                    name: "Railway",
                    linkLabel: "Account or workspace token",
                    href: "https://railway.com/account/tokens",
                    syncs: "Services, deployments, build logs, and crash traces",
                  },
                ].map((provider) => (
                  <div
                    key={provider.name}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 px-5 py-4 items-center"
                  >
                    <span className="sm:col-span-3 text-sm font-medium">
                      {provider.name}
                    </span>
                    <a
                      href={provider.href}
                      target="_blank"
                      rel="noreferrer"
                      className={`sm:col-span-4 inline-flex items-center gap-1 text-xs underline underline-offset-4 ${coralText}`}
                    >
                      {provider.linkLabel} <ArrowUpRight className="h-3 w-3" />
                    </a>
                    <span className={`sm:col-span-5 font-mono text-xs ${mutedText}`}>
                      {provider.syncs}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 05 AI investigator */}
            <section id="investigator" className="scroll-mt-28 lg:scroll-mt-24 py-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 05
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Turn on the AI investigator
                </h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Runmark uses{" "}
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noreferrer"
                  className={`underline underline-offset-4 ${coralText}`}
                >
                  Groq
                </a>{" "}
                by default for fast failure analysis, and checks every generated
                claim against actual log lines before storing or alerting.
              </p>

              <CodeBlock
                label=".env · Groq (default)"
                isDark={isDark}
                code={`AI_PROVIDER=groq
GROQ_API_KEY=gsk_your_api_key
GROQ_MODEL=llama-3.1-8b-instant`}
              />

              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Prefer keeping logs completely local? Pull a model with{" "}
                <a
                  href="https://ollama.com"
                  target="_blank"
                  rel="noreferrer"
                  className={`underline underline-offset-4 ${coralText}`}
                >
                  Ollama
                </a>{" "}
                and switch <code className={inlineCode}>AI_PROVIDER=ollama</code>:
              </p>

              <CodeBlock
                label=".env · Local Ollama"
                isDark={isDark}
                code={`AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b`}
              />
            </section>

            {/* 06 Trigger a failure */}
            <section id="break" className="scroll-mt-28 lg:scroll-mt-24 py-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 06
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Trigger a failure &amp; inspect
                </h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Push a failing commit to a connected repository, or let a Vercel /
                Railway deployment fail. Runmark ingests the webhook, deduplicates by
                delivery ID, slices the relevant error window from the job logs, and
                runs the ARQ investigation job.
              </p>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Open{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Incidents
                </strong>{" "}
                to inspect the diagnosed root cause, severity, suggested fix, and
                clickable verbatim log citations.
              </p>
            </section>

            {/* 07 Alerts & notifications */}
            <section id="alerts" className="scroll-mt-28 lg:scroll-mt-24 py-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 07
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Alerts &amp; notifications
                </h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Add Slack or Discord incoming webhooks directly inside{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Workspace Settings → Notifications
                </strong>
                . For email alerts, configure Resend in your backend environment:
              </p>

              <CodeBlock
                label=".env · Email alerts via Resend"
                isDark={isDark}
                code={`RESEND_API_KEY=re_your_api_key
EMAIL_FROM="Runmark <notifications@yourdomain.com>"`}
              />
            </section>

            {/* 08 Production */}
            <section id="production" className="scroll-mt-28 lg:scroll-mt-24 pt-12 space-y-5">
              <div className="space-y-1.5">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${coralText}`}>
                  Step · 08
                </p>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Deploy to production
                </h2>
              </div>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Deploy <code className={inlineCode}>frontend/</code> on{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Vercel
                </strong>{" "}
                with <code className={inlineCode}>NEXT_PUBLIC_API_URL</code>{" "}
                pointing to your API, and host{" "}
                <code className={inlineCode}>backend/</code> on{" "}
                <strong className={isDark ? "text-[#f4f0e8]" : "text-[#181715]"}>
                  Railway
                </strong>{" "}
                as two services (FastAPI web server + ARQ worker) backed by
                PostgreSQL and Redis.
              </p>

              <CodeBlock
                label=".env · Core backend variables"
                isDark={isDark}
                code={`DATABASE_URL=postgresql+asyncpg://...
REDIS_URL=redis://...
CORS_ORIGINS=https://your-app.vercel.app
FIREBASE_PROJECT_ID=your-firebase-project-id
GITHUB_WEBHOOK_SECRET=your-webhook-secret`}
              />
            </section>
          </div>
        </div>
      </main>

      {/* Bottom CTA */}
      <section className={`border-t ${borderCol}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-2xl font-semibold tracking-tight">
              Ready to see it{" "}
              <span className={`font-serif-display font-normal italic ${coralText}`}>
                in action?
              </span>
            </h3>
            <p className={`text-xs ${mutedText}`}>
              Explore the interactive workspace or inspect the full source code on
              GitHub.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDemo}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${primaryBtn}`}
            >
              <Play className="h-3 w-3 fill-current" />
              Try the live demo
            </button>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-medium transition-colors ${secondaryBtn}`}
            >
              View on GitHub
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Back to top"
              title="Back to top"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${secondaryBtn}`}
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
