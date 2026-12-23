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
  Moon,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Terminal,
  Users,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { signInWithGoogle } from "@/lib/firebase";

const REPO_URL = "https://github.com/ArjyaDey06/Runmark";
const THEME_STORAGE_KEY = "runmark_landing_theme";

const LOG_LINES: { num: string; text: string; kind?: "err" | "dim" }[] = [
  { num: "34", text: "    resp = client.post('/api/v1/checkout')", kind: "dim" },
  { num: "35", text: "    status_code = resp.status_code  # 500" },
  { num: "36", text: ">   assert status_code == 200", kind: "err" },
  {
    num: "48",
    text: "E   AssertionError: Checkout API failed with HTTP 500",
    kind: "err",
  },
];

const STAGES = [
  {
    badge: "Webhook received",
    tone: "amber",
    status: "workflow_run.completed · failure",
  },
  {
    badge: "Slicing logs",
    tone: "sky",
    status: "Isolating failing window L34–L48",
  },
  {
    badge: "Investigating",
    tone: "sky",
    status: "Groq analyzing root cause...",
  },
  {
    badge: "Verified",
    tone: "emerald",
    status: "2 of 2 citations matched verbatim",
  },
] as const;

const PIPELINE = [
  {
    step: "01",
    time: "< 50 ms",
    title: "Verified ingestion",
    body: "GitHub webhooks and Vercel/Railway deploy events are verified, deduplicated, and queued before anything blocks.",
  },
  {
    step: "02",
    time: "~1 s",
    title: "Log slicing",
    body: "A background worker fetches failed build or runtime logs, strips ANSI noise, and isolates the failing window.",
  },
  {
    step: "03",
    time: "~2 s",
    title: "Structured diagnosis",
    body: "Groq or local Ollama returns strict JSON: category, root cause, suggested fix, and confidence.",
  },
  {
    step: "04",
    time: "instant",
    title: "Citation check",
    body: "Every quoted line is matched verbatim against the real log in Python. Anything unproven is marked inconclusive.",
  },
];

const STACK = [
  "GitHub Actions",
  "Vercel",
  "Railway",
  "FastAPI",
  "Next.js",
  "Redis + ARQ",
  "Groq",
  "Slack",
  "Discord",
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
  const [activeTab, setActiveTab] = useState<"investigation" | "logs">("investigation");
  const [signingIn, setSigningIn] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark") setIsDark(true);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % STAGES.length);
    }, 2400);
    return () => clearInterval(timer);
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

  // Theme tokens
  const bgPage = isDark ? "bg-[#0d0c0b] text-[#f4f0e8]" : "bg-[#faf8f5] text-[#181715]";
  const borderCol = isDark ? "border-white/10" : "border-[#e6e1d7]";
  const surfaceBg = isDark ? "bg-[#151311]" : "bg-white";
  const subSurfaceBg = isDark ? "bg-[#1b1815]" : "bg-[#faf8f5]";
  const mutedText = isDark ? "text-[#9e9689]" : "text-[#6b655c]";
  const subtleText = isDark ? "text-[#7a7367]" : "text-[#8c8579]";
  const coralText = isDark ? "text-[#eb6a4d]" : "text-[#d95338]";
  const primaryBtn = isDark
    ? "bg-[#eb6a4d] text-[#0d0c0b] hover:bg-[#f07b60]"
    : "bg-[#181715] text-[#faf8f5] hover:bg-[#2c2a26]";
  const secondaryBtn = isDark
    ? "border-white/15 bg-[#161412] text-[#f4f0e8] hover:bg-[#1e1b18]"
    : "border-[#ded8cc] bg-white text-[#181715] hover:bg-[#f4f0e8]";

  return (
    <div className={`min-h-screen flex flex-col overflow-x-hidden transition-colors duration-300 ${bgPage}`}>
      {/* Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300 ${borderCol} ${
          isDark ? "bg-[#0d0c0b]/85" : "bg-[#faf8f5]/85"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/runmark%20logo.png"
              alt="Runmark"
              className="h-7 w-7 rounded-md object-cover"
            />
            <span className="text-sm font-semibold tracking-tight">runmark</span>
          </Link>

          <nav className={`hidden items-center gap-8 text-[13px] md:flex ${mutedText}`}>
            <a href="#how" className="hover:text-current transition-colors">
              How it works
            </a>
            <a href="#evidence" className="hover:text-current transition-colors">
              Verification
            </a>
            <a href="#features" className="hover:text-current transition-colors">
              Features
            </a>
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
            {/* Theme Toggle Pill */}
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
              onClick={enterDemo}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${primaryBtn}`}
            >
              Try demo
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </header>

      {/* 2-Column Asymmetric Hero */}
      <section className={`relative overflow-hidden border-b ${borderCol}`}>
        {/* Ambient backdrop: fine grid in light, warm coral glow in dark */}
        {isDark ? (
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[520px] rounded-full bg-[#d95338]/20 blur-[120px]"
          />
        ) : (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.55]"
            style={{
              backgroundImage:
                "linear-gradient(#ebe6dc 1px, transparent 1px), linear-gradient(90deg, #ebe6dc 1px, transparent 1px)",
              backgroundSize: "56px 56px",
              maskImage:
                "radial-gradient(ellipse 75% 65% at 60% 35%, black 25%, transparent 80%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 75% 65% at 60% 35%, black 25%, transparent 80%)",
            }}
          />
        )}

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-14 pb-16 md:pt-20 md:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] ${
                  isDark
                    ? "border-[#eb6a4d]/30 bg-[#eb6a4d]/10 text-[#eb6a4d]"
                    : "border-[#f2cbc3] bg-[#fdf1ee] text-[#b93822]"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#d95338] animate-pulse" />
                CI &amp; Deployments · Evidence-verified
              </div>

              <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[64px]">
                Every red build
                <br />
                <span className={`font-serif-display font-normal italic tracking-[-0.02em] ${coralText}`}>
                  explains itself.
                </span>
              </h1>

              <p className={`max-w-lg text-base leading-relaxed md:text-[17px] ${mutedText}`}>
                Monitor GitHub Actions, Vercel, and Railway. Catch failures the
                moment they happen, and get root-cause reports backed by verbatim
                log citations.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={enterDemo}
                  className={`inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium shadow-sm transition-all ${primaryBtn}`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Try the live demo
                </button>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={signingIn}
                  className={`inline-flex items-center gap-2.5 rounded-md border px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-60 ${secondaryBtn}`}
                >
                  <GoogleIcon className="h-4 w-4" />
                  {signingIn ? "Signing in..." : "Continue with Google"}
                </button>
              </div>

              {/* Compact Stack Strip */}
              <div className={`pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] ${subtleText}`}>
                {STACK.slice(0, 6).map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-[#d95338]/70" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Layered Incident Window */}
            <div className="lg:col-span-6 relative animate-fade-up [animation-delay:120ms]">
              <div
                className={`rounded-2xl border p-1.5 shadow-2xl transition-colors ${
                  isDark
                    ? "border-white/10 bg-[#1a1714]/80 shadow-black/60"
                    : "border-[#ded8cc] bg-white/80 shadow-[0_32px_70px_-30px_rgba(24,23,21,0.28)]"
                } backdrop-blur`}
              >
                <div className={`overflow-hidden rounded-xl border ${borderCol} ${surfaceBg}`}>
                  {/* Window Top Bar */}
                  <div className={`flex items-center justify-between border-b px-4 py-2.5 ${borderCol} ${subSurfaceBg}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fdf1ee] px-2 py-0.5 font-mono text-[10px] font-medium text-[#b93822]">
                        <XCircle className="h-3 w-3 text-[#d95338]" />
                        Workflow Failed
                      </span>
                      <span className={`hidden sm:inline font-mono text-[11px] truncate ${subtleText}`}>
                        #41 · 12m ago
                      </span>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                        stage.tone === "emerald"
                          ? "border-[#cfe3d6] bg-[#eef6f1] text-[#286646]"
                          : stage.tone === "amber"
                            ? "border-[#f0dcb4] bg-[#fdf6e9] text-[#9a6315]"
                            : "border-[#c7def2] bg-[#eef5fb] text-[#245e8f]"
                      }`}
                    >
                      {stage.badge}
                    </span>
                  </div>

                  {/* Progress line */}
                  <div className={`h-[2px] w-full ${isDark ? "bg-white/5" : "bg-[#efeae1]"}`}>
                    <div
                      className="h-full bg-[#d95338] transition-all duration-700 ease-out"
                      style={{ width: `${((stageIdx + 1) / STAGES.length) * 100}%` }}
                    />
                  </div>

                  {/* Tabs */}
                  <div className={`flex items-center gap-5 border-b px-4 pt-2.5 text-xs ${borderCol}`}>
                    {(["investigation", "logs"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setActiveTab(t)}
                        className={`pb-2 font-medium capitalize border-b-2 transition-colors ${
                          activeTab === t
                            ? `border-[#d95338] ${isDark ? "text-[#f4f0e8]" : "text-[#181715]"}`
                            : `border-transparent ${subtleText}`
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {/* Body */}
                  <div className="p-4 sm:p-5 space-y-4">
                    {activeTab === "investigation" ? (
                      <>
                        {/* Steps preview */}
                        <div className="grid grid-cols-3 gap-2 font-mono text-[10.5px]">
                          <div className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 ${borderCol} ${subSurfaceBg}`}>
                            <CheckCircle2 className="h-3 w-3 text-[#4e8567]" />
                            Build
                          </div>
                          <div className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 ${borderCol} ${subSurfaceBg}`}>
                            <XCircle className="h-3 w-3 text-[#d95338]" />
                            <span className={coralText}>pytest</span>
                          </div>
                          <div className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 ${borderCol} ${subSurfaceBg} ${subtleText}`}>
                            <GitBranch className="h-3 w-3" />
                            main
                          </div>
                        </div>

                        {/* Verdict */}
                        <div className={`rounded-lg border p-3.5 space-y-1.5 ${borderCol} ${subSurfaceBg}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold">
                              Root Cause Identified
                            </span>
                            <span className="rounded border border-[#cfe3d6] bg-[#eef6f1] px-1.5 py-0.5 font-mono text-[10px] text-[#286646]">
                              92% verified
                            </span>
                          </div>
                          <p className={`text-xs leading-relaxed ${mutedText}`}>
                            <code className="font-mono">POST /api/v1/checkout</code> returned HTTP 500 while{" "}
                            <code className="font-mono">test_checkout</code> asserts 200.
                          </p>
                        </div>
                      </>
                    ) : null}

                    {/* Evidence Logs */}
                    <div className={`rounded-lg border p-3 font-mono text-[11px] leading-6 ${borderCol} ${isDark ? "bg-[#0d0c0b]" : "bg-[#faf8f5]"}`}>
                      {LOG_LINES.map((line, i) => {
                        const visible = showLogs || i < 2;
                        const err = showLogs && line.kind === "err";
                        return (
                          <div
                            key={line.num}
                            className={`flex gap-3 rounded px-1.5 transition-all duration-300 ${
                              visible ? "opacity-100" : "opacity-25"
                            } ${
                              err
                                ? isDark
                                  ? "bg-[#d95338]/15 text-[#f28b75]"
                                  : "bg-[#fdf1ee] text-[#b93822]"
                                : line.kind === "dim"
                                  ? subtleText
                                  : mutedText
                            }`}
                          >
                            <span className={`w-5 shrink-0 select-none ${subtleText}`}>
                              {line.num}
                            </span>
                            <span className="truncate">{line.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Verified Pill */}
              <div
                className={`hidden sm:flex absolute -bottom-5 -right-2 items-center gap-3 rounded-xl border px-4 py-2.5 shadow-xl transition-all duration-500 ${borderCol} ${surfaceBg} ${
                  showVerdict ? "opacity-100 translate-y-0" : "opacity-90 translate-y-0.5"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#eef6f1]">
                  <ShieldCheck className="h-4 w-4 text-[#286646]" />
                </span>
                <div>
                  <p className="text-xs font-semibold">Root cause verified</p>
                  <p className={`font-mono text-[10px] ${subtleText}`}>
                    Matched against job logs
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Column Feature Strip right inside hero */}
          <div className={`mt-16 grid grid-cols-1 divide-y md:grid-cols-3 md:divide-x md:divide-y-0 rounded-xl border ${borderCol} ${surfaceBg} ${isDark ? "divide-white/10" : "divide-[#e6e1d7]"}`}>
            <div className="p-5 flex items-start gap-3">
              <ShieldCheck className={`h-4 w-4 mt-0.5 shrink-0 ${coralText}`} />
              <div>
                <p className="text-sm font-semibold">Verified ingestion</p>
                <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
                  HMAC-verified webhooks, delivery-ID dedup, and Vercel/Railway deploy sync.
                </p>
              </div>
            </div>
            <div className="p-5 flex items-start gap-3">
              <Cpu className={`h-4 w-4 mt-0.5 shrink-0 ${coralText}`} />
              <div>
                <p className="text-sm font-semibold">A cause, with proof</p>
                <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
                  Every quoted line is checked verbatim against the real log. No guesses.
                </p>
              </div>
            </div>
            <div className="p-5 flex items-start gap-3">
              <Users className={`h-4 w-4 mt-0.5 shrink-0 ${coralText}`} />
              <div>
                <p className="text-sm font-semibold">Built for teams</p>
                <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
                  Multi-workspace RBAC plus deduplicated Email, Slack, and Discord alerts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className={`border-b ${borderCol} ${surfaceBg}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4 lg:sticky lg:top-24 self-start space-y-4">
              <h2 className="text-3xl font-semibold leading-[1.1] tracking-[-0.03em] md:text-[40px]">
                From red build to{" "}
                <span className={`font-serif-display font-normal italic ${coralText}`}>
                  verified answer
                </span>{" "}
                in seconds.
              </h2>
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Ingestion returns immediately. Log parsing, AI diagnosis, and alerts
                run asynchronously in Redis + ARQ.
              </p>
            </div>

            <ol className="lg:col-span-8 relative">
              <span
                aria-hidden
                className={`absolute left-[19px] top-3 bottom-3 w-px bg-gradient-to-b from-[#d95338] ${
                  isDark ? "via-white/15 to-white/10" : "via-[#e6e1d7] to-[#e6e1d7]"
                }`}
              />
              {PIPELINE.map((item) => (
                <li key={item.step} className="relative flex gap-6 pb-10 last:pb-0">
                  <span
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-medium ${borderCol} ${surfaceBg} ${coralText}`}
                  >
                    {item.step}
                  </span>
                  <div className="pt-1.5 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="text-base font-semibold">{item.title}</h3>
                      <span className={`font-mono text-[11px] ${subtleText}`}>{item.time}</span>
                    </div>
                    <p className={`mt-1.5 max-w-lg text-sm leading-relaxed ${mutedText}`}>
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
      <section id="evidence" className={`border-b ${borderCol} bg-[#141311] text-[#f4f0e8]`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
          <div className="max-w-2xl space-y-4">
            <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em] md:text-[44px]">
              If the log doesn&apos;t prove it,{" "}
              <span className="font-serif-display font-normal italic text-[#e8735b]">
                Runmark won&apos;t say it.
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-[#a8a194]">
              Every excerpt returned by the model is checked character for character
              against the fetched log. No match, no claim.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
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
                Found verbatim in the log. Report ships at{" "}
                <span className="text-[#5fb383]">95% confidence</span>.
              </p>
            </div>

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
                <span className="text-[#e0a64a]">inconclusive</span> instead of guessing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Bento */}
      <section id="features" className={`border-b ${borderCol}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 md:py-24">
          <h2 className="max-w-xl text-3xl font-semibold leading-[1.1] tracking-[-0.03em] md:text-[40px]">
            Built for solo developers{" "}
            <span className="font-serif-display font-normal italic">and</span> teams.
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
            <div className={`md:col-span-4 rounded-2xl border p-6 ${borderCol} ${surfaceBg}`}>
              <Users className={`h-4 w-4 ${coralText}`} />
              <h3 className="mt-3 text-base font-semibold">Workspaces &amp; RBAC</h3>
              <p className={`mt-1 max-w-md text-sm leading-relaxed ${mutedText}`}>
                Auto-created personal workspace plus team workspaces with invite links
                and owner, admin, or member roles.
              </p>
            </div>

            <div className={`md:col-span-2 rounded-2xl border p-6 ${borderCol} ${surfaceBg}`}>
              <Lock className={`h-4 w-4 ${coralText}`} />
              <h3 className="mt-3 text-base font-semibold">GitHub + Providers</h3>
              <p className={`mt-1 text-sm leading-relaxed ${mutedText}`}>
                Scoped GitHub App plus Vercel &amp; Railway deployment monitoring.
              </p>
            </div>

            <div className={`md:col-span-2 rounded-2xl border p-6 ${borderCol} ${surfaceBg}`}>
              <Cpu className={`h-4 w-4 ${coralText}`} />
              <h3 className="mt-3 text-base font-semibold">Groq or Ollama</h3>
              <p className={`mt-1 text-sm leading-relaxed ${mutedText}`}>
                Fast cloud inference or local models on your own hardware.
              </p>
            </div>

            <div className={`md:col-span-4 rounded-2xl border p-6 ${borderCol} ${surfaceBg}`}>
              <Bell className={`h-4 w-4 ${coralText}`} />
              <h3 className="mt-3 text-base font-semibold">Alerts where you already are</h3>
              <p className={`mt-1 max-w-md text-sm leading-relaxed ${mutedText}`}>
                Send finished investigations to Email, Slack, or Discord — tracked per
                destination so retries never double-send.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20">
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
      <footer className={`mt-auto border-t ${borderCol}`}>
        <div className={`mx-auto max-w-6xl px-4 sm:px-6 py-6 flex flex-col items-center justify-between gap-4 text-xs sm:flex-row ${mutedText}`}>
          <div className="flex items-center gap-2.5">
            <Terminal className={`h-3.5 w-3.5 ${coralText}`} />
            <span className={`font-semibold ${isDark ? "text-[#f4f0e8]" : "text-[#181715]"}`}>
              runmark
            </span>
            <span className={`font-mono text-[10px] ${subtleText}`}>v0.2.0</span>
          </div>
          <div className="flex items-center gap-5">
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-current">
              Source
            </a>
            <span>
              Built by{" "}
              <a
                href="https://github.com/ArjyaDey06"
                target="_blank"
                rel="noreferrer"
                className={`font-serif-display text-sm italic underline decoration-[#d95338] underline-offset-4 hover:text-[#d95338] ${
                  isDark ? "text-[#f4f0e8]" : "text-[#181715]"
                }`}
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
