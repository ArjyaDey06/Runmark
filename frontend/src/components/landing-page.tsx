"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Moon,
  Play,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Webhook,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { EllipticalOrbit } from "@/components/ui/orbiting-circles";

const REPO_URL = "https://github.com/ArjyaDey06/Runmark";
const THEME_STORAGE_KEY = "runmark_landing_theme";

const INTEGRATIONS = [
  { name: "GitHub", src: "/github-actions.svg" },
  { name: "Vercel", src: "/vercel-icon.svg" },
  { name: "Railway", src: "/railway-icon.svg" },
  { name: "Groq", src: "/groq.svg" },
  { name: "Ollama", src: "/ollama-icon.svg" },
  { name: "Slack", src: "/slack-icon.svg" },
  { name: "Discord", src: "/discord-icon.svg" },
  { name: "Email", src: "/google-gmail.svg" },
];

const ORBIT_GROUPS = [
  {
    tilt: -50,
    duration: 24,
    reverse: false,
    coral: false,
    items: [
      { name: "GitHub", src: "/github-icon.svg" },
      { name: "Vercel", src: "/vercel-icon.svg" },
      { name: "Railway", src: "/railway-icon.svg" },
    ],
  },
  {
    tilt: 10,
    duration: 28,
    reverse: true,
    coral: true,
    items: [
      { name: "Groq", src: "/groq.svg" },
      { name: "Ollama", src: "/ollama-icon.svg" },
      { name: "GitHub Actions", src: "/github-actions.svg" },
    ],
  },
  {
    tilt: 70,
    duration: 22,
    reverse: false,
    coral: false,
    items: [
      { name: "Slack", src: "/slack-icon.svg" },
      { name: "Discord", src: "/discord-icon.svg" },
      { name: "Gmail", src: "/google-gmail.svg" },
    ],
  },
];

const MINI_BARS = [38, 62, 45, 78, 54, 90, 42, 68, 84, 52, 95, 72];

const HERO_LINE_1 = ["Every", "red", "build"];
const HERO_LINE_2 = ["explains", "itself."];
const HERO_SUBTITLE_WORDS =
  "Monitor GitHub Actions, Vercel, and Railway. Catch failures the moment they happen, and get root-cause reports with verified log evidence.".split(
    " "
  );

export function LandingPage() {
  const { enterDemo } = useAuth();
  const [rangeTab, setRangeTab] = useState<"7d" | "14d" | "30d">("14d");
  const [isDark, setIsDark] = useState(true);
  const [isMobileOrbit, setIsMobileOrbit] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobileOrbit(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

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

  function toggleTheme() {
    setIsDark((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      }
      return next;
    });
  }

  // Theme tokens
  const bgPage = isDark ? "bg-[#0d0c0b] text-[#f4f0e8]" : "bg-[#faf8f5] text-[#181715]";
  const borderCol = isDark ? "border-white/10" : "border-[#e6e1d7]";
  const cardBg = isDark ? "bg-[#151311]" : "bg-white";
  const subBg = isDark ? "bg-[#1b1815]" : "bg-[#faf8f5]";
  const mutedText = isDark ? "text-[#a39b8e]" : "text-[#6b655c]";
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
              src="/runmark%20logo.svg"
              alt="Runmark"
              className="h-7 w-7 rounded-md object-contain"
            />
            <span className="text-sm font-semibold tracking-tight">runmark</span>
          </Link>

          <nav className={`hidden items-center gap-8 text-[13px] md:flex ${mutedText}`}>
            <a href="#how" className="hover:text-current transition-colors">
              How it works
            </a>
            <a href="#why" className="hover:text-current transition-colors">
              Features
            </a>
            <a href="#integrations" className="hover:text-current transition-colors">
              Integrations
            </a>
            <Link href="/docs" className="hover:text-current transition-colors">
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
            <Link
              href="/docs"
              className={`md:hidden px-2.5 py-1.5 text-xs font-medium transition-colors ${mutedText} hover:text-current`}
            >
              Docs
            </Link>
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

      {/* HERO: 2-Column Editorial + Tilted Mini-App Window */}
      <section className="relative overflow-hidden">
        {isDark ? (
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 right-[-8%] h-[420px] w-[520px] rounded-full bg-[#d95338]/20 blur-[120px]"
          />
        ) : (
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 right-[-8%] h-[440px] w-[440px] rounded-full border border-[#e6e1d7]/70"
          />
        )}

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-14 md:pt-16 md:pb-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="min-w-0 lg:col-span-5 space-y-5">
              <h1 className="text-[36px] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-[58px]">
                <span className="block">
                  {HERO_LINE_1.map((word, idx) => (
                    <React.Fragment key={word}>
                      <span className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
                        <span
                          className="animate-word-reveal"
                          style={{ animationDelay: `${idx * 75}ms` }}
                        >
                          {word}
                        </span>
                      </span>
                      {idx < HERO_LINE_1.length - 1 ? " " : ""}
                    </React.Fragment>
                  ))}
                </span>
                <span
                  className={`block font-serif-display font-normal italic tracking-[-0.02em] ${coralText}`}
                >
                  {HERO_LINE_2.map((word, idx) => (
                    <React.Fragment key={word}>
                      <span className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em] pr-[0.06em] -mr-[0.06em]">
                        <span
                          className="animate-word-reveal"
                          style={{
                            animationDelay: `${(HERO_LINE_1.length + idx) * 75}ms`,
                          }}
                        >
                          {word}
                        </span>
                      </span>
                      {idx < HERO_LINE_2.length - 1 ? " " : ""}
                    </React.Fragment>
                  ))}
                </span>
              </h1>

              <p className={`max-w-md text-[15px] leading-relaxed ${mutedText}`}>
                {HERO_SUBTITLE_WORDS.map((word, idx) => (
                  <React.Fragment key={`${word}-${idx}`}>
                    <span className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em]">
                      <span
                        className="animate-word-reveal"
                        style={{ animationDelay: `${360 + idx * 28}ms` }}
                      >
                        {word}
                      </span>
                    </span>
                    {idx < HERO_SUBTITLE_WORDS.length - 1 ? " " : ""}
                  </React.Fragment>
                ))}
              </p>
            </div>

            {/* Right Orbital Integration Diagram */}
            <div className="min-w-0 lg:col-span-7 flex items-center justify-center animate-fade-up [animation-delay:120ms]">
              <div
                style={{
                  width: isMobileOrbit ? 288 : 360,
                  height: isMobileOrbit ? 288 : 360,
                }}
                className="relative flex shrink-0 items-center justify-center select-none"
              >
                {/* Ambient coral glow behind center */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute h-32 w-32 sm:h-40 sm:w-40 rounded-full blur-3xl ${
                    isDark ? "bg-[#d95338]/20" : "bg-[#d95338]/12"
                  }`}
                />

                {/* Center Runmark Logo */}
                <div
                  className={`relative z-20 flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border transition-transform duration-500 hover:scale-105 ${
                    isDark
                      ? "border-white/15 bg-[#141311] shadow-[0_0_50px_-10px_rgba(217,83,56,0.35)]"
                      : "border-[#181715]/10 bg-[#141311] shadow-[0_20px_50px_-15px_rgba(217,83,56,0.35)]"
                  }`}
                >
                  <img
                    src="/runmark%20logo.svg"
                    alt="Runmark"
                    className="h-11 w-11 sm:h-14 sm:w-14 object-contain"
                  />
                </div>

                {/* 3 Clean Atom-Style Elliptical Orbits (3 tools per orbit) */}
                {ORBIT_GROUPS.map((group, idx) => (
                  <EllipticalOrbit
                    key={`${group.tilt}-${isMobileOrbit ? "m" : "d"}`}
                    size={isMobileOrbit ? 288 : 360}
                    rx={isMobileOrbit ? 130 : 164}
                    ry={isMobileOrbit ? 66 : 82}
                    tilt={group.tilt}
                    duration={group.duration}
                    reverse={group.reverse}
                    startOffset={idx * 18}
                    pathClassName={
                      group.coral
                        ? isDark
                          ? "stroke-[#d95338]/30 stroke-[1.25]"
                          : "stroke-[#d95338]/35 stroke-[1.25]"
                        : isDark
                          ? "stroke-white/15 stroke-[1.25]"
                          : "stroke-[#181715]/15 stroke-[1.25]"
                    }
                  >
                    {group.items.map((item) => (
                      <img
                        key={item.name}
                        src={item.src}
                        alt={item.name}
                        title={item.name}
                        className={`h-6 w-6 sm:h-7 sm:w-7 object-contain transition-transform duration-300 hover:scale-125 ${
                          isDark
                            ? "brightness-0 invert opacity-85 hover:opacity-100 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
                            : "grayscale opacity-85 hover:grayscale-0 hover:opacity-100 drop-shadow-[0_2px_8px_rgba(24,23,21,0.12)]"
                        }`}
                      />
                    ))}
                  </EllipticalOrbit>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom 3-Card Live Investigation Strip */}
          <div
            className={`mt-12 grid grid-cols-1 sm:grid-cols-3 rounded-2xl border overflow-hidden divide-y sm:divide-y-0 sm:divide-x ${borderCol} ${cardBg} ${
              isDark
                ? "divide-white/10 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)]"
                : "divide-[#e8e4dc] shadow-[0_20px_50px_-26px_rgba(24,23,21,0.14)]"
            }`}
          >
            {/* Card 1: Deployment Failed */}
            <div className="relative flex flex-col justify-between p-5 min-h-[116px] overflow-hidden">
              <div className="flex items-start gap-2.5">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#d95338]" />
                <div>
                  <p className="text-xs font-semibold">Deployment Failed</p>
                  <p className={`mt-0.5 font-mono text-[11px] ${subtleText}`}>
                    Vercel · 12m ago
                  </p>
                </div>
              </div>
              <svg
                viewBox="0 0 240 44"
                fill="none"
                aria-hidden="true"
                className="mt-3 h-8 w-full"
              >
                <path
                  d="M0 36 C 28 36, 40 20, 66 24 C 92 28, 108 38, 134 28 C 158 18, 178 12, 204 20 C 218 24, 230 14, 240 8"
                  stroke="#d95338"
                  strokeWidth="1.5"
                  strokeOpacity="0.65"
                />
                <path
                  d="M0 36 C 28 36, 40 20, 66 24 C 92 28, 108 38, 134 28 C 158 18, 178 12, 204 20 C 218 24, 230 14, 240 8 L 240 44 L 0 44 Z"
                  fill="#d95338"
                  fillOpacity="0.08"
                />
              </svg>
            </div>

            {/* Card 2: Investigating */}
            <div className="flex flex-col justify-center p-5 min-h-[116px]">
              <div className="flex items-start gap-2.5">
                <Loader2 className={`mt-0.5 h-4 w-4 shrink-0 animate-spin ${mutedText}`} />
                <div>
                  <p className="text-xs font-semibold">Investigating...</p>
                  <p className={`mt-0.5 text-[11.5px] ${mutedText}`}>
                    Checking logs &amp; verifying claims
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Root Cause Found */}
            <div className="flex flex-col justify-between p-5 min-h-[116px]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#5fb383]" />
                <div>
                  <p className="text-xs font-semibold">Root Cause Found</p>
                  <p className={`mt-0.5 text-[11.5px] ${mutedText}`}>
                    Checkout returned HTTP 500 in step &apos;test&apos;
                  </p>
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={enterDemo}
                  className={`inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                    isDark ? "text-[#f4f0e8] hover:text-[#eb6a4d]" : "text-[#181715] hover:text-[#d95338]"
                  }`}
                >
                  View report
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 01: WHY RUNMARK */}
      <section id="why" className={`border-t ${borderCol}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 md:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-4 space-y-2">
              <h2 className="text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-3xl">
                A deeper look into every{" "}
                <span className={`font-serif-display font-normal italic ${coralText}`}>
                  failure.
                </span>
              </h2>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                From raw runner logs to verified diagnosis — with complete
                transparency.
              </p>
            </div>

            <div className={`lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x rounded-xl border ${borderCol} ${cardBg} ${isDark ? "divide-white/10" : "divide-[#e6e1d7]"}`}>
                <div className="p-5 space-y-2">
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${borderCol} ${subBg}`}>
                    <ShieldCheck className={`h-4 w-4 ${coralText}`} />
                  </span>
                  <h3 className="text-sm font-semibold">Verified ingestion</h3>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    GitHub webhooks are HMAC-verified, deduplicated by delivery ID, and stored safely.
                  </p>
                </div>
                <div className="p-5 space-y-2">
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${borderCol} ${subBg}`}>
                    <Search className={`h-4 w-4 ${coralText}`} />
                  </span>
                  <h3 className="text-sm font-semibold">A cause, with proof</h3>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    Every quoted line is matched verbatim against the real job or deploy log.
                  </p>
                </div>
                <div className="p-5 space-y-2">
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${borderCol} ${subBg}`}>
                    <Users className={`h-4 w-4 ${coralText}`} />
                  </span>
                  <h3 className="text-sm font-semibold">Team-ready</h3>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    Personal &amp; team workspaces, RBAC roles, and Email, Slack &amp; Discord alerts.
                  </p>
                </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: CONTAINED DARK EVIDENCE BANNER */}
      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-4">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#141311] p-7 sm:p-10 text-[#f4f0e8] shadow-xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em]">
                Evidence,{" "}
                <span className="font-serif-display font-normal italic text-[#e8735b]">
                  not guesses.
                </span>
              </h2>
              <p className="text-xs leading-relaxed text-[#a8a194]">
                Runmark&apos;s AI investigator reads your logs, isolates the error,
                and checks every claim against actual log lines before alerting.
              </p>
              <a
                href="#how"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#faf8f5] px-3.5 py-2 text-xs font-medium text-[#181715] hover:bg-white transition-colors"
              >
                See how it works
                <ArrowDown className="h-3 w-3" />
              </a>
            </div>

            <div className="lg:col-span-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Unverified Claim Card */}
              <div className="flex-1 rounded-2xl border border-white/10 bg-[#1c1a17] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f4f0e8]">
                    <XCircle className="h-3.5 w-3.5 text-[#d95338]" />
                    Failed Claim
                  </span>
                  <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-[#a8a194]">
                    Unverified
                  </span>
                </div>
                <p className="text-sm text-[#e2dcd0]">
                  &ldquo;Deployment failed due to memory limits.&rdquo;
                </p>
                <div className="flex items-center gap-1.5 border-t border-white/10 pt-3 font-mono text-[11px] text-[#e8735b]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  No matching log found → downgraded
                </div>
              </div>

              <ArrowRight className="h-4 w-4 shrink-0 self-center text-[#7a7367] rotate-90 sm:rotate-0" />

              {/* Verified Diagnosis Card */}
              <div className="flex-1 rounded-2xl border border-[#5fb383]/30 bg-[#1c1a17] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f4f0e8]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#5fb383]" />
                    Verified Diagnosis
                  </span>
                  <span className="rounded bg-[#286646]/30 px-2 py-0.5 font-mono text-[10px] text-[#6fd19b]">
                    Verified
                  </span>
                </div>
                <p className="text-sm text-[#e2dcd0]">
                  &ldquo;Checkout returned HTTP 500 at line 36.&rdquo;
                </p>
                <div className="flex items-center gap-1.5 border-t border-white/10 pt-3 font-mono text-[11px] text-[#6fd19b]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Matched in logs at L34–L48
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03: INTEGRATIONS */}
      <section id="integrations" className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-14 md:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-3xl">
              Works with{" "}
              <span className={`font-serif-display font-normal italic ${coralText}`}>
                your stack.
              </span>
            </h2>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Connect GitHub, Vercel, Railway, AI models, and alert channels in
              one workspace.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-4 sm:grid-cols-8 gap-3">
            {INTEGRATIONS.map((item) => (
              <div
                key={item.name}
                className="group flex flex-col items-center justify-center gap-2.5 py-2 text-center transition-all hover:-translate-y-0.5"
              >
                <img
                  src={item.src}
                  alt={item.name}
                  className={`h-8 w-8 object-contain transition-all group-hover:scale-110 ${
                    isDark
                      ? "brightness-0 invert opacity-75 group-hover:opacity-100"
                      : "grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100"
                  }`}
                />
                <span className={`text-[11px] font-medium ${mutedText} group-hover:text-current`}>
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: FOR TEAMS (MINI DASHBOARD PREVIEW) */}
      <section className={`border-t ${borderCol}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 md:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-4 space-y-3">
              <h2 className="text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-3xl">
                Built for teams that{" "}
                <span className={`font-serif-display font-normal italic ${coralText}`}>
                  ship.
                </span>
              </h2>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                Track repository health, unify CI &amp; deployment timelines, and
                never miss a critical failure.
              </p>
              <button
                type="button"
                onClick={enterDemo}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${secondaryBtn}`}
              >
                Explore workspace
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="lg:col-span-8">
              <div className={`rounded-2xl border p-5 shadow-sm ${borderCol} ${cardBg}`}>
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-inherit">
                  <div className="flex items-center gap-2">
                    <img
                      src="/runmark%20logo.svg"
                      alt="Runmark"
                      className="h-5 w-5 rounded object-contain"
                    />
                    <span className="text-xs font-semibold">Acme Engineering</span>
                  </div>
                  <div className={`inline-flex rounded-md border p-0.5 font-mono text-[10px] ${borderCol} ${subBg}`}>
                    {(["7d", "14d", "30d"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRangeTab(r)}
                        className={`rounded px-2 py-0.5 transition-colors ${
                          rangeTab === r
                            ? isDark
                              ? "bg-[#2a2521] text-[#f4f0e8]"
                              : "bg-white text-[#181715] shadow-sm"
                            : subtleText
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Repo Health */}
                  <div className={`rounded-xl border p-4 space-y-3 ${borderCol} ${subBg}`}>
                    <p className="text-xs font-medium">Repository Health</p>
                    <div className="flex items-center gap-4">
                      <div className="relative flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#4e8567] text-xs font-semibold">
                        92%
                      </div>
                      <div className="space-y-1 text-[11px]">
                        <p className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#4e8567]" />
                          Healthy <span className={`font-mono ${subtleText}`}>12</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#d4942a]" />
                          At Risk <span className={`font-mono ${subtleText}`}>1</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#d95338]" />
                          Failed <span className={`font-mono ${subtleText}`}>1</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Recent Incidents */}
                  <div className={`rounded-xl border p-4 space-y-2.5 ${borderCol} ${subBg}`}>
                    <p className="text-xs font-medium">Recent Incidents</p>
                    {[
                      { id: "#41", time: "12m ago", status: "Failed", tone: "rose" },
                      { id: "#40", time: "1h ago", status: "Resolved", tone: "emerald" },
                      { id: "#39", time: "2h ago", status: "Resolved", tone: "emerald" },
                    ].map((row) => (
                      <div key={row.id} className="flex items-center justify-between text-[11px]">
                        <span className="font-mono">
                          {row.id}{" "}
                          <span className={subtleText}>{row.time}</span>
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                            row.tone === "rose"
                              ? "bg-[#fdf1ee] text-[#b93822]"
                              : "bg-[#eef6f1] text-[#286646]"
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Deployments Mini Bars */}
                  <div className={`rounded-xl border p-4 flex flex-col justify-between ${borderCol} ${subBg}`}>
                    <p className="text-xs font-medium">Deployments</p>
                    <div className="mt-3 flex items-end gap-1.5 h-14">
                      {MINI_BARS.map((h, idx) => (
                        <span
                          key={idx}
                          className={`flex-1 rounded-t transition-all ${
                            idx === 5 || idx === 10 ? "bg-[#d95338]" : "bg-[#d95338]/40"
                          }`}
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 05: HOW IT WORKS (4-STEP HORIZONTAL PIPELINE) */}
      <section id="how" className={`border-t ${borderCol}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 md:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-4 space-y-2">
              <h2 className="text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-3xl">
                From a red build to a{" "}
                <span className={`font-serif-display font-normal italic ${coralText}`}>
                  verified
                </span>{" "}
                report.
              </h2>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                An async pipeline built for fast, grounded debugging.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { icon: Webhook, title: "Ingest", sub: "Webhooks & Logs" },
                { icon: Search, title: "Investigate", sub: "Slice & Analyze" },
                { icon: Sparkles, title: "Diagnose", sub: "Verify Citations" },
                { icon: CheckCircle2, title: "Notify", sub: "Alerts & Reports" },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className={`rounded-xl border p-4 text-center space-y-1.5 ${borderCol} ${cardBg}`}
                  >
                    <Icon className={`h-4 w-4 mx-auto ${coralText}`} />
                    <p className="text-xs font-semibold">{step.title}</p>
                    <p className={`text-[11px] ${subtleText}`}>{step.sub}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM DARK CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 pb-12">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#141311] px-7 py-12 sm:px-12 text-[#f4f0e8]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -bottom-10 text-[180px] font-bold leading-none text-[#d95338]/20 select-none"
          >
            R
          </div>
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <h2 className="text-3xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-4xl">
              Stop scrolling logs.
              <br />
              <span className="font-serif-display font-normal italic text-[#e8735b]">
                Start knowing.
              </span>
            </h2>

            <div className="space-y-3 max-w-sm">
              <p className="text-xs leading-relaxed text-[#a8a194]">
                Try Runmark today and turn your failed builds and deployments into
                clear, verified answers.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={enterDemo}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#faf8f5] px-4 py-2 text-xs font-medium text-[#181715] hover:bg-white transition-colors"
                >
                  <Play className="h-3 w-3 fill-[#d95338] text-[#d95338]" />
                  Try the live demo
                </button>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#f4f0e8] hover:bg-white/5 transition-colors"
                >
                  View on GitHub
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={`mt-auto border-t ${borderCol} ${cardBg}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <div className={`grid grid-cols-1 gap-8 md:grid-cols-12 md:divide-x ${isDark ? "md:divide-white/10" : "md:divide-[#e6e1d7]"}`}>
            {/* Brand Column */}
            <div className="md:col-span-5 md:pr-8 space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/runmark%20logo.svg"
                  alt="Runmark"
                  className="h-6 w-6 rounded object-contain"
                />
                <span
                  className={`font-serif-display italic text-2xl tracking-tight leading-none ${
                    isDark ? "text-[#f4f0e8]" : "text-[#181715]"
                  }`}
                >
                  Runmark<span className={coralText}>.</span>
                </span>
              </div>
              <p className="text-base font-medium leading-snug">
                Every red build{" "}
                <span className={`font-serif-display font-normal italic ${coralText}`}>
                  explains itself.
                </span>
              </p>
              <p className={`max-w-xs text-xs leading-relaxed ${mutedText}`}>
                Monitor GitHub Actions, Vercel, and Railway, and get root-cause
                reports backed by verbatim log citations.
              </p>
            </div>

            {/* Product */}
            <div className="md:col-span-2 md:px-6 space-y-3">
              <p className={`font-mono text-[10px] uppercase tracking-widest ${subtleText}`}>
                Product
              </p>
              <ul className={`space-y-2 text-xs ${mutedText}`}>
                <li>
                  <a
                    href="#why"
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Why Runmark
                  </a>
                </li>
                <li>
                  <a
                    href="#integrations"
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Integrations
                  </a>
                </li>
                <li>
                  <a
                    href="#how"
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    How it works
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={enterDemo}
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors cursor-pointer ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Live Demo
                  </button>
                </li>
              </ul>
            </div>

            {/* Console */}
            <div className="md:col-span-2 md:px-6 space-y-3">
              <p className={`font-mono text-[10px] uppercase tracking-widest ${subtleText}`}>
                Console
              </p>
              <ul className={`space-y-2 text-xs ${mutedText}`}>
                <li>
                  <Link
                    href="/login"
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/runs"
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Workflow Runs
                  </Link>
                </li>
                <li>
                  <Link
                    href="/deployments"
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Deployments
                  </Link>
                </li>
                <li>
                  <Link
                    href="/incidents"
                    className={`underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Incidents
                  </Link>
                </li>
              </ul>
            </div>

            {/* Project */}
            <div className="md:col-span-3 md:pl-6 space-y-3">
              <p className={`font-mono text-[10px] uppercase tracking-widest ${subtleText}`}>
                Project
              </p>
              <ul className={`space-y-2 text-xs ${mutedText}`}>
                <li>
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1 underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    GitHub Repository <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <Link
                    href="/docs"
                    className={`inline-flex items-center gap-1 underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Documentation
                  </Link>
                </li>
                <li>
                  <a
                    href="https://runmark-production.up.railway.app/health"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    API Health
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4e8567]" />
                  </a>
                </li>
                <li>
                  <a
                    href={`${REPO_URL}/issues`}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1 underline-offset-4 hover:underline decoration-[#d95338]/70 transition-colors ${
                      isDark ? "hover:text-[#f4f0e8]" : "hover:text-[#181715]"
                    }`}
                  >
                    Report an Issue <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className={`mt-10 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-sm ${borderCol} ${mutedText}`}>
            <span>
              © {new Date().getFullYear()} Runmark. Built by{" "}
              <a
                href="https://github.com/ArjyaDey06"
                target="_blank"
                rel="noreferrer"
                className={`font-serif-display text-lg italic underline decoration-[#d95338]/85 decoration-[1.5px] underline-offset-4 transition-colors hover:text-[#d95338] ${
                  isDark ? "text-[#f4f0e8]" : "text-[#181715]"
                }`}
              >
                Arjya Dey
              </a>
              .
            </span>

            <div className="flex items-center gap-4">
              <span className={`font-mono text-xs ${subtleText}`}>v0.2.0</span>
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
        </div>
      </footer>
    </div>
  );
}
