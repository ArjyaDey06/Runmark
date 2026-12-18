"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Cpu,
  GitBranch,
  Lock,
  Mail,
  Play,
  ShieldAlert,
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

const STAGES = [
  { badge: "Webhook received", tone: "amber", status: "workflow_run.completed · failure" },
  { badge: "Slicing logs", tone: "sky", status: "Isolating failing window L32–L48" },
  { badge: "Investigating", tone: "sky", status: "Groq reasoning over 6 log lines" },
  { badge: "Code regression", tone: "rose", status: "2 of 2 citations verified" },
] as const;

const STACK = [
  "GitHub Actions",
  "FastAPI",
  "Next.js",
  "PostgreSQL",
  "Redis + ARQ",
  "Groq",
  "Ollama",
  "Firebase Auth",
  "Resend",
  "Slack",
  "Discord",
];

const PIPELINE = [
  {
    step: "01",
    time: "< 50 ms",
    title: "Verified ingestion",
    body: "workflow_run and workflow_job webhooks are HMAC-checked and deduplicated by delivery ID before anything touches the database.",
  },
  {
    step: "02",
    time: "~1 s",
    title: "Log slicing",
    body: "A background worker fetches failed job logs, strips ANSI noise, and cuts numbered windows around the failing step.",
  },
  {
    step: "03",
    time: "~2 s",
    title: "Structured diagnosis",
    body: "Groq or a local Ollama model returns strict JSON: category, root cause, next action, and confidence.",
  },
  {
    step: "04",
    time: "instant",
    title: "Citation check",
    body: "Every quoted line is matched against the real log in Python. Anything unproven is downgraded to inconclusive.",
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

function toneClass(tone: string) {
  if (tone === "rose") return "border-[#f2cbc3] bg-[#fdf1ee] text-[#b93822]";
  if (tone === "amber") return "border-[#f0dcb4] bg-[#fdf6e9] text-[#9a6315]";
  return "border-[#c7def2] bg-[#eef5fb] text-[#245e8f]";
}

export function LandingPage() {
  const router = useRouter();
  const { enterDemo } = useAuth();
  const [stageIdx, setStageIdx] = useState(0);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % STAGES.length);
    }, 2400);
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

  const stage = STAGES[stageIdx];
  const showLogs = stageIdx >= 1;
  const showVerdict = stageIdx === 3;

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#181715] flex flex-col overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#e6e1d7]/80 bg-[#faf8f5]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#181715] text-[#faf8f5]">
              <Terminal className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold tracking-tight">runmark</span>
          </Link>

          <nav className="hidden items-center gap-8 text-[13px] text-[#5e5950] md:flex">
            <a href="#how" className="hover:text-[#181715] transition-colors">
              How it works
            </a>
            <a href="#evidence" className="hover:text-[#181715] transition-colors">
              Verification
            </a>
            <a href="#features" className="hover:text-[#181715] transition-colors">
              Features
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#181715] transition-colors"
            >
              GitHub <ArrowUpRight className="h-3 w-3" />
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium text-[#5e5950] hover:text-[#181715] transition-colors"
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={enterDemo}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#181715] px-3.5 py-1.5 text-xs font-medium text-[#faf8f5] transition-colors hover:bg-[#2c2a26]"
            >
              Try demo
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#e6e1d7]">
        {/* fine grid backdrop */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.55]"
          style={{
            backgroundImage:
              "linear-gradient(#ebe6dc 1px, transparent 1px), linear-gradient(90deg, #ebe6dc 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage:
              "radial-gradient(ellipse 70% 60% at 50% 30%, black 30%, transparent 80%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 70% 60% at 50% 30%, black 30%, transparent 80%)",
          }}
        />

        <div className="relative mx-auto max-w-6xl px-6 pt-20 pb-16 md:pt-28">
          <div className="mx-auto max-w-3xl text-center animate-fade-up">
            <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[76px]">
              Every red build
              <br />
              <span className="font-serif-display font-normal italic tracking-[-0.02em] text-[#d95338]">
                explains itself.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#565148] md:text-[17px]">
              Runmark watches your GitHub Actions. When a run fails, it reads the
              logs, finds the failing lines, and hands you a root cause where every
              claim is checked against the log itself.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={enterDemo}
                className="group inline-flex items-center gap-2 rounded-md bg-[#181715] px-5 py-2.5 text-sm font-medium text-[#faf8f5] shadow-[0_8px_24px_-10px_rgba(24,23,21,0.5)] transition-all hover:bg-[#2c2a26]"
              >
                <Play className="h-3.5 w-3.5 fill-[#d95338] text-[#d95338]" />
                Try the live demo
                <span className="font-mono text-[10px] text-[#a39c90]">no sign-up</span>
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
            </div>
          </div>

          {/* Product window */}
          <div className="relative mx-auto mt-16 max-w-4xl animate-fade-up [animation-delay:150ms]">
            <div className="rounded-2xl border border-[#ded8cc] bg-white/70 p-1.5 shadow-[0_40px_80px_-40px_rgba(24,23,21,0.35)] backdrop-blur">
              <div className="overflow-hidden rounded-xl border border-[#e6e1d7] bg-white">
                {/* window chrome */}
                <div className="flex items-center justify-between border-b border-[#efeae1] bg-[#faf8f5] px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#e6e1d7]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#e6e1d7]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#e6e1d7]" />
                    </div>
                    <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] text-[#5e5950]">
                      <GitBranch className="h-3.5 w-3.5 text-[#7a7367]" />
                      acme/checkout-api
                      <span className="text-[#bdb6a8]">/</span>
                      API Tests #41
                    </div>
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors duration-300 ${toneClass(stage.tone)}`}
                  >
                    {stage.badge}
                  </span>
                </div>

                <div className="h-[2px] w-full bg-[#efeae1]">
                  <div
                    className="h-full bg-[#d95338] transition-all duration-700 ease-out"
                    style={{ width: `${((stageIdx + 1) / STAGES.length) * 100}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5">
                  {/* logs */}
                  <div className="md:col-span-3 border-b md:border-b-0 md:border-r border-[#efeae1] p-5">
                    <p className="mb-3 font-mono text-[10.5px] text-[#8c8579]">
                      job: pytest-suite · step 4
                    </p>
                    <div className="rounded-lg border border-[#e6e1d7] bg-[#faf8f5] p-3 font-mono text-[11.5px] leading-6">
                      {LOG_LINES.map((line, i) => {
                        const visible = showLogs || i < 2;
                        const err = showLogs && line.kind === "err";
                        return (
                          <div
                            key={line.num}
                            className={`flex gap-3 rounded px-2 transition-all duration-500 ${
                              visible ? "opacity-100" : "opacity-20"
                            } ${
                              err
                                ? "bg-[#fdf1ee] text-[#b93822]"
                                : line.kind === "dim"
                                  ? "text-[#8c8579]"
                                  : "text-[#3f3b35]"
                            }`}
                          >
                            <span className="w-5 shrink-0 select-none text-[#a39c90]">
                              {line.num}
                            </span>
                            <span className="truncate">{line.text}</span>
                            {err && showVerdict && (
                              <CheckCircle2 className="ml-auto h-3.5 w-3.5 shrink-0 self-center text-[#286646]" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* verdict */}
                  <div className="md:col-span-2 p-5 flex flex-col">
                    <p className="mb-3 font-mono text-[10.5px] text-[#8c8579]">
                      diagnosis
                    </p>
                    {showVerdict ? (
                      <div key="verdict" className="space-y-3 animate-fade-up">
                        <p className="text-[15px] font-semibold leading-snug">
                          Checkout returns 500, but the test expects 200.
                        </p>
                        <p className="text-xs leading-relaxed text-[#6b655c]">
                          <span className="font-medium text-[#286646]">Fix: </span>
                          check the payment validation handler for an unhandled
                          exception when <code className="font-mono text-[11px] text-[#181715]">discount_code</code> is missing.
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="rounded border border-[#cfe3d6] bg-[#eef6f1] px-1.5 py-0.5 font-mono text-[10px] text-[#286646]">
                            92% confidence
                          </span>
                          <span className="rounded border border-[#e6e1d7] bg-[#faf8f5] px-1.5 py-0.5 font-mono text-[10px] text-[#5e5950]">
                            groq
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {[0.9, 0.7, 0.8].map((w, i) => (
                          <div
                            key={i}
                            className="h-2.5 rounded bg-[#f1ede5] animate-pulse"
                            style={{ width: `${w * 100}%` }}
                          />
                        ))}
                        <p className="pt-2 font-mono text-[11px] text-[#8c8579]">
                          {stage.status}
                        </p>
                      </div>
                    )}

                    <div className="mt-auto pt-5 flex items-center gap-1.5 font-mono text-[10.5px] text-[#7a7367]">
                      <ShieldCheck
                        className={`h-3.5 w-3.5 ${showVerdict ? "text-[#286646]" : "text-[#bdb6a8]"}`}
                      />
                      {showVerdict ? "citations verified in log" : "awaiting verification"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* floating alert toast */}
            <div
              className={`absolute -right-3 -bottom-6 hidden md:flex items-center gap-3 rounded-xl border border-[#e6e1d7] bg-white px-4 py-3 shadow-[0_20px_40px_-20px_rgba(24,23,21,0.35)] transition-all duration-500 ${
                showVerdict ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              }`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fdf1ee]">
                <Mail className="h-4 w-4 text-[#d95338]" />
              </span>
              <div>
                <p className="text-xs font-semibold">Alert sent to #ci-failures</p>
                <p className="font-mono text-[10px] text-[#8c8579]">email · slack · discord</p>
              </div>
            </div>
          </div>
        </div>

        {/* stack marquee */}
        <div className="relative border-t border-[#e6e1d7] bg-white/60 py-4 overflow-hidden">
          <div className="flex w-max animate-marquee gap-12 whitespace-nowrap font-mono text-xs text-[#8c8579]">
            {[...STACK, ...STACK].map((s, i) => (
              <span key={i} className="flex items-center gap-12">
                {s}
                <span className="text-[#d8d3c8]">/</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-b border-[#e6e1d7] bg-white">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4 lg:sticky lg:top-24 self-start space-y-4">
              <h2 className="text-3xl font-semibold leading-[1.1] tracking-[-0.03em] md:text-[40px]">
                From red build to{" "}
                <span className="font-serif-display font-normal italic text-[#d95338]">
                  verified answer
                </span>{" "}
                in seconds.
              </h2>
              <p className="text-sm leading-relaxed text-[#6b655c]">
                The webhook returns immediately. Log parsing, model reasoning, and
                alerts all happen in the background, so GitHub never waits on us.
              </p>
            </div>

            <ol className="lg:col-span-8 relative">
              <span
                aria-hidden
                className="absolute left-[19px] top-3 bottom-3 w-px bg-gradient-to-b from-[#d95338] via-[#e6e1d7] to-[#e6e1d7]"
              />
              {PIPELINE.map((item) => (
                <li key={item.step} className="relative flex gap-6 pb-10 last:pb-0">
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e6e1d7] bg-white font-mono text-xs font-medium text-[#d95338]">
                    {item.step}
                  </span>
                  <div className="pt-1.5 flex-1 rounded-xl border border-transparent transition-colors">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="text-base font-semibold">{item.title}</h3>
                      <span className="font-mono text-[11px] text-[#8c8579]">{item.time}</span>
                    </div>
                    <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[#6b655c]">
                      {item.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Evidence */}
      <section id="evidence" className="border-b border-[#e6e1d7] bg-[#141311] text-[#f4f0e8]">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="max-w-2xl space-y-4">
            <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em] md:text-[44px]">
              If the log doesn&apos;t prove it,{" "}
              <span className="font-serif-display font-normal italic text-[#e8735b]">
                Runmark won&apos;t say it.
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-[#a8a194]">
              Models sound confident even when they&apos;re wrong. So every excerpt
              the model quotes is matched character for character against the real
              job log. No match, no claim.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* verified */}
            <div className="rounded-xl border border-white/10 bg-[#1b1916] p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <ShieldCheck className="h-4 w-4 text-[#5fb383]" />
                  Verified
                </span>
                <span className="font-mono text-[10px] text-[#8c8579]">job:config L39</span>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-white/5 bg-[#12110f] p-3 font-mono text-[11.5px] leading-6 text-[#d9d3c7]">
{`key = os.environ['STRIPE_SECRET_KEY']
KeyError: 'STRIPE_SECRET_KEY'`}
              </pre>
              <p className="mt-4 text-xs leading-relaxed text-[#9e978b]">
                Found word for word in the log. Report ships at{" "}
                <span className="text-[#5fb383]">95% confidence</span>.
              </p>
            </div>

            {/* downgraded */}
            <div className="rounded-xl border border-white/10 bg-[#1b1916] p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <ShieldAlert className="h-4 w-4 text-[#e0a64a]" />
                  Downgraded
                </span>
                <span className="font-mono text-[10px] text-[#8c8579]">job:e2e L88</span>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-white/5 bg-[#12110f] p-3 font-mono text-[11.5px] leading-6 text-[#8c8579] line-through decoration-[#e0a64a]/60">
{`TimeoutError: locator.click:
Timeout 30000ms exceeded.`}
              </pre>
              <p className="mt-4 text-xs leading-relaxed text-[#9e978b]">
                Not in the log. Marked{" "}
                <span className="text-[#e0a64a]">inconclusive</span> and capped at 35%
                instead of guessing.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-3">
            {[
              { k: "Pure Python", v: "No second model grading the first" },
              { k: "Honest fallback", v: "Empty or expired logs never get a guess" },
              { k: "Swappable model", v: "Groq in the cloud or Ollama on your box" },
            ].map((r) => (
              <div key={r.k} className="bg-[#1b1916] p-4">
                <p className="text-sm font-medium">{r.k}</p>
                <p className="mt-0.5 text-xs text-[#9e978b]">{r.v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features bento */}
      <section id="features" className="border-b border-[#e6e1d7] bg-[#faf8f5]">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="max-w-xl text-3xl font-semibold leading-[1.1] tracking-[-0.03em] md:text-[40px]">
            Built for solo developers{" "}
            <span className="font-serif-display font-normal italic">and</span> whole
            teams.
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-6">
            <div className="md:col-span-4 rounded-2xl border border-[#e6e1d7] bg-white p-6">
              <Users className="h-4 w-4 text-[#d95338]" />
              <h3 className="mt-3 text-base font-semibold">Workspaces & roles</h3>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-[#6b655c]">
                Everyone gets a personal workspace. Spin up team workspaces, invite
                people with a link, and give them owner, admin, or member access.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { n: "Alex Rivera", r: "owner" },
                  { n: "Priya Nair", r: "admin" },
                  { n: "Sam Chen", r: "member" },
                ].map((m) => (
                  <span
                    key={m.n}
                    className="inline-flex items-center gap-2 rounded-full border border-[#e6e1d7] bg-[#faf8f5] py-1 pl-1 pr-3 text-xs"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#181715] text-[9px] font-semibold text-[#faf8f5]">
                      {m.n[0]}
                    </span>
                    {m.n}
                    <span className="font-mono text-[10px] text-[#8c8579]">{m.r}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-[#e6e1d7] bg-white p-6">
              <Lock className="h-4 w-4 text-[#d95338]" />
              <h3 className="mt-3 text-base font-semibold">Scoped GitHub App</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#6b655c]">
                Read-only access. Turn monitoring on or off per repository.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-[#e6e1d7] bg-white p-6">
              <Cpu className="h-4 w-4 text-[#d95338]" />
              <h3 className="mt-3 text-base font-semibold">Groq or Ollama</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#6b655c]">
                Fast cloud inference, or keep everything on your own hardware.
              </p>
            </div>

            <div className="md:col-span-4 rounded-2xl border border-[#e6e1d7] bg-white p-6">
              <Bell className="h-4 w-4 text-[#d95338]" />
              <h3 className="mt-3 text-base font-semibold">Alerts where you already are</h3>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-[#6b655c]">
                Send each finished investigation to email, Slack, or Discord. Each
                destination is tracked, so retries never double-send.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {["Email", "Slack", "Discord"].map((c) => (
                  <div
                    key={c}
                    className="flex items-center justify-between rounded-lg border border-[#e6e1d7] bg-[#faf8f5] px-3 py-2 text-xs"
                  >
                    {c}
                    <span className="h-1.5 w-1.5 rounded-full bg-[#286646]" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-[#faf8f5]">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="relative overflow-hidden rounded-3xl bg-[#181715] px-8 py-16 text-center md:py-20">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[#d95338]/25 blur-3xl"
            />
            <h2 className="relative text-4xl font-semibold leading-[1] tracking-[-0.035em] text-[#faf8f5] sm:text-6xl">
              Stop scrolling logs.
              <br />
              <span className="font-serif-display font-normal italic text-[#e8735b]">
                Start knowing.
              </span>
            </h2>
            <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={enterDemo}
                className="inline-flex items-center gap-2 rounded-md bg-[#faf8f5] px-5 py-2.5 text-sm font-medium text-[#181715] transition-colors hover:bg-white"
              >
                <Play className="h-3.5 w-3.5 fill-[#d95338] text-[#d95338]" />
                Try the live demo
              </button>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 rounded-md border border-white/15 px-5 py-2.5 text-sm font-medium text-[#faf8f5] transition-colors hover:bg-white/5 disabled:opacity-60"
              >
                <GoogleIcon className="h-4 w-4" />
                {signingIn ? "Signing in..." : "Continue with Google"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#e6e1d7] bg-[#faf8f5]">
        <div className="mx-auto max-w-6xl px-6 py-6 flex flex-col items-center justify-between gap-4 text-xs text-[#6b655c] sm:flex-row">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-3.5 w-3.5 text-[#d95338]" />
            <span className="font-semibold text-[#181715]">runmark</span>
            <span className="font-mono text-[10px] text-[#8c8579]">v0.1.0</span>
          </div>
          <div className="flex items-center gap-5">
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-[#181715]">
              Source
            </a>
            <span>
              Built by{" "}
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
        </div>
      </footer>
    </div>
  );
}

