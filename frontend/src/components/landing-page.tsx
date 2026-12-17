"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  GitBranch,
  Search,
  ShieldCheck,
  Terminal,
} from "lucide-react";

const SAMPLE_LOG_LINES = [
  { num: "L38", text: "Installing dependencies from pyproject.toml...", err: false },
  { num: "L39", text: "Running pytest -q tests/test_checkout.py", err: false },
  { num: "L40", text: "def test_checkout_endpoint():", err: false },
  { num: "L41", text: "    resp = client.post('/api/v1/checkout')", err: false },
  { num: "L42", text: "E   AssertionError: expected HTTP 200, got 500", err: true },
  { num: "L43", text: "Process completed with exit code 1.", err: true },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#181715] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#e6e1d7] bg-[#faf8f5]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-14 px-6 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#181715] text-[#faf8f5]">
              <Terminal className="h-3.5 w-3.5" />
            </span>
            <span className="font-semibold tracking-tight text-sm text-[#181715]">
              runmark
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 font-mono text-[11px] uppercase tracking-widest text-[#666158]">
            <a href="#how-it-works" className="hover:text-[#181715] transition-colors">
              How it works
            </a>
            <a href="#investigator" className="hover:text-[#181715] transition-colors">
              Investigator
            </a>
            <a
              href="https://github.com/ArjyaDey06/Runmark"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#181715] transition-colors"
            >
              GitHub
            </a>
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#181715] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[#faf8f5] hover:bg-[#2d2a26] transition-colors"
          >
            Console
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section (Pic 1 inspired, Warm White Editorial) */}
      <section className="relative overflow-hidden border-b border-[#e6e1d7]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(#cfc8ba 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="relative max-w-6xl mx-auto px-6 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7a7367]">
              GitHub Actions · Evidence-Bound AI
            </p>

            <h1 className="text-5xl sm:text-6xl md:text-[68px] font-black tracking-tight leading-[0.95] text-[#181715]">
              KNOW WHY
              <br />
              THE WORKFLOW
              <br />
              <span className="text-[#d95338]">BROKE.</span>
            </h1>

            <p className="max-w-xl text-base md:text-lg text-[#565148] leading-relaxed">
              Connect your GitHub repositories. When a workflow fails, Runmark
              reads the job logs, isolates the failing step, and gives you a
              root-cause explanation backed by verbatim log citations.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-md bg-[#181715] px-5 py-3 text-sm font-medium text-[#faf8f5] hover:bg-[#2d2a26] transition-colors shadow-sm"
              >
                Open the console
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://github.com/ArjyaDey06/Runmark"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#dcd6ca] bg-white px-5 py-3 text-sm font-medium text-[#181715] hover:bg-[#f4f0e8] transition-colors"
              >
                View the source
                <ArrowUpRight className="h-4 w-4 text-[#7a7367]" />
              </a>
            </div>
          </div>

          {/* Right: Editorial Log Magnifier Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-xl border border-[#dfd9cd] bg-white p-5 shadow-[0_14px_40px_rgba(24,23,21,0.06)] space-y-4">
              <div className="flex items-center justify-between border-b border-[#efeae1] pb-3">
                <div className="flex items-center gap-2 font-mono text-[11px] text-[#5e5950]">
                  <GitBranch className="h-3.5 w-3.5 text-[#d95338]" />
                  <span>ci-fail-demo · main</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded border border-[#f2cbc3] bg-[#fdf1ee] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#b93822]">
                  Failed
                </span>
              </div>

              <div className="rounded-lg border border-[#e9e4da] bg-[#faf8f5] p-3.5 font-mono text-[11px] leading-relaxed space-y-1">
                {SAMPLE_LOG_LINES.map((line) => (
                  <div
                    key={line.num}
                    className={`flex gap-3 px-2 py-0.5 rounded ${
                      line.err
                        ? "bg-[#fdf1ee] text-[#b93822] font-medium"
                        : "text-[#6b655c]"
                    }`}
                  >
                    <span className="text-[#9e978b] select-none">{line.num}</span>
                    <span className="truncate">{line.text}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-[#d95338]/30 bg-[#fdf7f5] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#b93822] font-semibold">
                    <Search className="h-3 w-3" />
                    Root Cause · Code Regression
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#286646]">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified L42
                  </span>
                </div>
                <p className="text-xs text-[#3f3b35] leading-relaxed">
                  Checkout endpoint returned HTTP 500 instead of 200 in{" "}
                  <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#e8dfd6]">
                    tests/test_checkout.py
                  </code>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-b border-[#e6e1d7] bg-white"
      >
        <div className="max-w-6xl mx-auto px-6 py-16 space-y-10">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7a7367]">
              How It Works
            </p>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#181715]">
              From webhook to verified answer in seconds.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: "01",
                title: "Connect & Select Repos",
                desc: "Install the Runmark GitHub App on your account or team workspace and toggle monitoring for specific repositories.",
              },
              {
                step: "02",
                title: "Idempotent Ingestion",
                desc: "GitHub workflow_run and workflow_job webhooks are signature-verified, deduplicated, and stored in PostgreSQL.",
              },
              {
                step: "03",
                title: "Evidence-Bound AI",
                desc: "A background ARQ worker slices failing log lines, queries Groq or Ollama, and verifies every citation verbatim.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-[#e6e1d7] bg-[#faf8f5] p-6 space-y-3"
              >
                <span className="font-mono text-xs font-semibold text-[#d95338]">
                  {item.step}
                </span>
                <h3 className="text-base font-semibold text-[#181715]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5e5950] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Investigator Section */}
      <section
        id="investigator"
        className="border-b border-[#e6e1d7] bg-[#faf8f5]"
      >
        <div className="max-w-6xl mx-auto px-6 py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#286646]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero Hallucination Policy
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#181715]">
              If the logs don&apos;t prove it, Runmark won&apos;t invent it.
            </h2>
            <p className="text-sm text-[#5e5950] leading-relaxed">
              Every AI diagnosis is checked against the raw job log before it
              ever reaches your dashboard, Discord channel, or inbox.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-md border border-[#dcd6ca] bg-white px-5 py-2.5 text-sm font-medium text-[#181715] hover:bg-[#f4f0e8] transition-colors shrink-0"
          >
            Sign in to workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Closing CTA + Footer (Pic 3 inspired) */}
      <footer className="mt-auto bg-[#f4f0e8]">
        <div className="max-w-6xl mx-auto px-6 py-20 flex flex-col md:flex-row md:items-end justify-between gap-10 border-b border-[#e2dcd0]">
          <div className="space-y-6">
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight leading-[0.98] text-[#181715]">
              THE NEXT RED BUILD
              <br />
              EXPLAINS ITSELF<span className="text-[#d95338]">.</span>
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-md bg-[#181715] px-5 py-2.5 text-sm font-medium text-[#faf8f5] hover:bg-[#2d2a26] transition-colors"
              >
                Open the console
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://github.com/ArjyaDey06/Runmark"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#4a463f] hover:text-[#181715] px-3 py-2"
              >
                View the source
              </a>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 rounded-xl border border-[#e0dad0] bg-white px-4 py-3 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fdf1ee] text-[#d95338]">
              <Search className="h-5 w-5" />
            </div>
            <div className="text-xs">
              <p className="font-semibold text-[#181715]">Runmark Detective</p>
              <p className="font-mono text-[10px] text-[#7a7367]">
                Groq · Ollama · Supabase
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6b655c]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#181715]">
              <Terminal className="h-3.5 w-3.5 text-[#d95338]" />
              runmark
            </span>
            <span>·</span>
            <span>
              Built by{" "}
              <a
                href="https://github.com/ArjyaDey06"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[#181715] hover:underline"
              >
                Arjya Dey
              </a>
            </span>
          </div>

          <div className="flex items-center gap-6 font-mono text-[11px]">
            <Link href="/login" className="hover:text-[#181715]">
              Console
            </Link>
            <a
              href="https://github.com/ArjyaDey06/Runmark"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#181715]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
