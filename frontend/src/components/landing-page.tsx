"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Cpu,
  GitBranch,
  Lock,
  Play,
  ShieldCheck,
  Terminal,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { signInWithGoogle } from "@/lib/firebase";

const REPO_URL = "https://github.com/ArjyaDey06/Runmark";

const LOG_LINES: { num: string; text: string; kind?: "err" | "dim" }[] = [
  { num: "32", text: "pytest -q tests/test_checkout.py", kind: "dim" },
  { num: "33", text: "def test_checkout():" },
  { num: "34", text: "    resp = client.post('/api/v1/checkout')" },
  { num: "35", text: "    status_code = resp.status_code  # 500" },
  { num: "36", text: ">   assert status_code == 200", kind: "err" },
  {
    num: "48",
    text: "E   AssertionError: Checkout API failed with HTTP 500",
    kind: "err",
  },
];

const DEMO_STAGES = [
  {
    badge: "Webhook Received",
    tone: "amber",
    status: "Step 1/4 · workflow_run.completed (failure)",
  },
  {
    badge: "Slicing Logs",
    tone: "sky",
    status: "Step 2/4 · Extracting failing lines L32–L48",
  },
  {
    badge: "Investigating",
    tone: "sky",
    status: "Step 3/4 · Groq analyzing root cause...",
  },
  {
    badge: "Code Regression",
    tone: "rose",
    status: "Step 4/4 · 2 citations verified verbatim",
  },
] as const;

const PIPELINE = [
  {
    step: "01",
    title: "Signature-verified ingestion",
    body: "GitHub workflow_run and workflow_job webhooks are HMAC-verified and deduplicated by delivery ID before hitting the database.",
  },
  {
    step: "02",
    title: "Deterministic log slicing",
    body: "A background ARQ worker fetches failed job logs, strips ANSI escape codes, and isolates numbered windows around the failure.",
  },
  {
    step: "03",
    title: "Structured AI diagnosis",
    body: "Groq or local Ollama produces a strict JSON verdict with root cause, category, confidence score, and next action.",
  },
  {
    step: "04",
    title: "Verbatim citation check",
    body: "Every quoted line is matched against the actual log in Python. Unverified claims are downgraded to inconclusive.",
  },
];

function GoogleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

export function LandingPage() {
  const router = useRouter();
  const { enterDemo } = useAuth();
  const [stageIdx, setStageIdx] = useState(3);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % DEMO_STAGES.length);
    }, 2200);
    return () => clearInterval(timer);
  }, []);

  async function handleGoogleLogin() {
    setSigningIn(true);
    try {
      await signInWithGoogle();
      router.replace("/");
    } catch {
      router.push("/login");
    } finally {
      setSigningIn(false);
    }
  }

  const stage = DEMO_STAGES[stageIdx];
  const showLogs = stageIdx >= 1;
  const showVerdict = stageIdx === 3;

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#181715] flex flex-col">
      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-[#e6e1d7] bg-[#faf8f5]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#181715] text-[#faf8f5]">
              <Terminal className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold tracking-tight">runmark</span>
          </Link>

          <nav className="hidden items-center gap-8 text-[13px] text-[#5e5950] md:flex">
            <a href="#pipeline" className="hover:text-[#181715] transition-colors">
              Pipeline
            </a>
            <a href="#evidence" className="hover:text-[#181715] transition-colors">
              Verification
            </a>
            <a href="#features" className="hover:text-[#181715] transition-colors">
              Capabilities
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#181715] transition-colors"
            >
              GitHub
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={enterDemo}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#ded8cc] bg-white px-3 py-1.5 text-xs font-medium text-[#181715] transition-colors hover:bg-[#f4f0e8]"
            >
              <Play className="h-3 w-3 text-[#d95338]" />
              Try Demo
            </button>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#5e5950] hover:text-[#181715] transition-colors"
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="inline-flex items-center gap-2 rounded-md border border-[#ded8cc] bg-white px-3.5 py-1.5 text-xs font-medium text-[#181715] shadow-sm transition-colors hover:bg-[#f4f0e8] disabled:opacity-60"
            >
              <GoogleIcon className="h-3.5 w-3.5" />
              {signingIn ? "Signing in..." : "Sign in with Google"}
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-[#e6e1d7]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-6 py-20 md:py-28 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="text-5xl font-semibold leading-[0.98] tracking-[-0.035em] text-[#181715] sm:text-6xl lg:text-[68px]">
              Every red build
              <br />
              <span className="font-serif-display font-normal italic tracking-[-0.015em] text-[#d95338]">
                explains itself.
              </span>
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-[#565148] md:text-[17px]">
              Runmark monitors your GitHub Actions workflows. When a run fails,
              it reads the job logs, isolates the failing step, and delivers a
              root-cause report backed by verbatim log citations.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={enterDemo}
                className="inline-flex items-center gap-2 rounded-md bg-[#181715] px-5 py-2.5 text-sm font-medium text-[#faf8f5] transition-colors hover:bg-[#2c2a26]"
              >
                <Play className="h-3.5 w-3.5 text-[#d95338]" />
                Try Live Demo
              </button>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 rounded-md border border-[#ded8cc] bg-white px-5 py-2.5 text-sm font-medium text-[#181715] transition-colors hover:bg-[#f4f0e8] disabled:opacity-60"
              >
                <GoogleIcon className="h-4 w-4" />
                {signingIn ? "Signing in..." : "Continue with Google"}
              </button>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-2 py-2.5 text-sm font-medium text-[#5e5950] transition-colors hover:text-[#181715]"
              >
                Email login →
              </Link>
            </div>
          </div>

          {/* Animated Live-Loop Investigation Card (Video-like progression) */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-[#ded8cc] bg-white shadow-[0_20px_50px_-24px_rgba(24,23,21,0.16)] overflow-hidden">
              {/* Top bar */}
              <div className="flex items-center justify-between border-b border-[#efeae1] bg-[#faf8f5] px-4 py-2.5">
                <div className="flex items-center gap-2 font-mono text-[11px] text-[#5e5950]">
                  <GitBranch className="h-3.5 w-3.5 text-[#7a7367]" />
                  <span>ArjyaDey06/project-failure</span>
                  <span className="text-[#bdb6a8]">·</span>
                  <span>CI #1</span>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors duration-300 ${
                    stage.tone === "rose"
                      ? "border-[#f2cbc3] bg-[#fdf1ee] text-[#b93822]"
                      : stage.tone === "amber"
                        ? "border-[#f0dcb4] bg-[#fdf6e9] text-[#9a6315]"
                        : "border-[#c7def2] bg-[#eef5fb] text-[#245e8f]"
                  }`}
                >
                  {stage.badge}
                </span>
              </div>

              {/* Stage progress bar */}
              <div className="h-0.5 w-full bg-[#efeae1]">
                <div
                  className="h-full bg-[#d95338] transition-all duration-500"
                  style={{ width: `${((stageIdx + 1) / DEMO_STAGES.length) * 100}%` }}
                />
              </div>

              <div className="p-5 space-y-4">
                {/* Verdict header (transitions in cleanly at stage 3) */}
                <div className="min-h-[60px] flex flex-col justify-center">
                  {showVerdict ? (
                    <div className="space-y-1 transition-opacity duration-300">
                      <p className="text-sm font-semibold text-[#181715]">
                        Test fails because it asserts HTTP 200, but checkout
                        returns 500.
                      </p>
                      <p className="text-xs leading-relaxed text-[#6b655c]">
                        <span className="font-medium text-[#286646]">
                          Next step:
                        </span>{" "}
                        Inspect the checkout handler or update the expected
                        status in{" "}
                        <code className="rounded bg-[#f6f3ec] px-1 py-0.5 font-mono text-[11px] text-[#181715]">
                          tests/test_checkout.py
                        </code>
                        .
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 text-xs text-[#6b655c]">
                      <span className="h-2 w-2 rounded-full bg-[#d95338] animate-ping" />
                      <span className="font-mono">{stage.status}</span>
                    </div>
                  )}
                </div>

                {/* Log lines (appear from stage 1 onward) */}
                <div className="rounded-lg border border-[#e6e1d7] bg-[#faf8f5] p-3 font-mono text-[11.5px] leading-6 min-h-[168px]">
                  {LOG_LINES.map((line, i) => {
                    const visible = showLogs || i < 2;
                    const highlightErr = showLogs && line.kind === "err";
                    return (
                      <div
                        key={line.num}
                        className={`flex gap-3 rounded px-2 transition-all duration-300 ${
                          !visible ? "opacity-20" : "opacity-100"
                        } ${
                          highlightErr
                            ? "bg-[#fdf1ee] text-[#b93822] font-medium"
                            : line.kind === "dim"
                              ? "text-[#8c8579]"
                              : "text-[#3f3b35]"
                        }`}
                      >
                        <span className="w-5 shrink-0 select-none text-[#a39c90]">
                          {line.num}
                        </span>
                        <span className="truncate">{line.text}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Footer bar */}
                <div className="flex items-center justify-between border-t border-[#efeae1] pt-3 font-mono text-[10.5px] text-[#7a7367]">
                  <span
                    className={`inline-flex items-center gap-1.5 transition-colors ${
                      showVerdict ? "text-[#286646]" : "text-[#8c8579]"
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {stage.status}
                  </span>
                  <span>{showVerdict ? "96% confidence" : "live trace"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pipeline */}
      <section id="pipeline" className="border-b border-[#e6e1d7] bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#181715] md:text-4xl">
              From webhook to{" "}
              <span className="font-serif-display font-normal italic">
                verified answer.
              </span>
            </h2>
            <p className="max-w-sm text-sm text-[#6b655c]">
              Webhook ingestion returns immediately; log parsing, LLM reasoning,
              and alert delivery run asynchronously in Redis + ARQ.
            </p>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#e6e1d7] rounded-xl border border-[#e6e1d7] bg-[#faf8f5] md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-4">
            {PIPELINE.map((item) => (
              <div key={item.step} className="p-6 space-y-2.5">
                <span className="font-mono text-[11px] font-medium text-[#d95338]">
                  {item.step}
                </span>
                <h3 className="text-sm font-semibold text-[#181715]">
                  {item.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-[#6b655c]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Evidence Section */}
      <section
        id="evidence"
        className="border-b border-[#e6e1d7] bg-[#141311] text-[#f4f0e8]"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-20 md:py-24 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.025em] md:text-4xl">
              If the log doesn&apos;t prove it,{" "}
              <span className="font-serif-display font-normal italic text-[#d95338]">
                Runmark won&apos;t invent it.
              </span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-[#a8a194]">
              Every excerpt returned by the model is checked character for
              character against the fetched job log. If a citation cannot be
              verified, the incident is downgraded to inconclusive instead of
              presenting a guess.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:col-span-6">
            {[
              {
                title: "Deterministic Python verifier",
                desc: "No second LLM judging the first — pure substring verification against the ANSI-stripped log.",
              },
              {
                title: "Honest inconclusive fallback",
                desc: "Empty, expired, or uncorroborated logs cap confidence and surface the raw run link.",
              },
              {
                title: "Swappable inference backend",
                desc: "Use Groq for fast cloud inference or point AI_PROVIDER=ollama at your own hardware.",
              },
            ].map((row) => (
              <div
                key={row.title}
                className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#1b1916] p-4"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#d95338]" />
                <div>
                  <p className="text-sm font-medium text-[#f4f0e8]">
                    {row.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#9e978b]">
                    {row.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="features" className="border-b border-[#e6e1d7] bg-[#faf8f5]">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
          <h2 className="mb-10 text-3xl font-semibold tracking-[-0.025em] text-[#181715]">
            Built for individual developers and teams.
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Lock,
                title: "Scoped GitHub App",
                desc: "Read-only permissions with per-repository monitoring toggles.",
              },
              {
                icon: Users,
                title: "Workspaces & RBAC",
                desc: "Auto-created personal workspace plus team workspaces with owner, admin, and member roles.",
              },
              {
                icon: Cpu,
                title: "Groq or Ollama",
                desc: "Direct httpx structured JSON inference with automatic model fallback.",
              },
              {
                icon: Bell,
                title: "Deduplicated Alerts",
                desc: "Discord and email notifications tracked per destination so retries never double-send.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-xl border border-[#e6e1d7] bg-white p-5 space-y-2.5"
                >
                  <Icon className="h-4 w-4 text-[#d95338]" />
                  <h3 className="text-sm font-semibold text-[#181715]">
                    {f.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#6b655c]">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-[#f4f0e8]">
        <div className="mx-auto max-w-6xl px-6 py-16 flex flex-col justify-between gap-8 border-b border-[#e2dcd0] md:flex-row md:items-end">
          <h2 className="text-4xl font-semibold leading-[0.98] tracking-[-0.03em] text-[#181715] sm:text-5xl">
            Stop scrolling logs.
            <br />
            <span className="font-serif-display font-normal italic text-[#d95338]">
              Start knowing.
            </span>
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="inline-flex items-center gap-2.5 rounded-md bg-[#181715] px-5 py-2.5 text-sm font-medium text-[#faf8f5] transition-colors hover:bg-[#2c2a26] disabled:opacity-60"
            >
              <GoogleIcon className="h-4 w-4" />
              {signingIn ? "Signing in..." : "Sign in with Google"}
            </button>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-md border border-[#dcd6ca] bg-white px-5 py-2.5 text-sm font-medium text-[#181715] transition-colors hover:bg-[#faf8f5]"
            >
              Email sign in
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-6 py-5 flex flex-col items-center justify-between gap-4 text-xs text-[#6b655c] sm:flex-row">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-3.5 w-3.5 text-[#d95338]" />
            <span className="font-semibold text-[#181715]">runmark</span>
            <span className="font-mono text-[10px] text-[#8c8579]">v0.1.0</span>
          </div>
          <span>
            Designed &amp; built by{" "}
            <a
              href="https://github.com/ArjyaDey06"
              target="_blank"
              rel="noreferrer"
              className="font-serif-display text-sm italic text-[#181715] underline decoration-[#d95338] underline-offset-4 hover:text-[#d95338]"
            >
              Arjya Dey
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
