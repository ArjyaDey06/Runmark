"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck, Terminal } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
} from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const { firebaseUser, loading } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && firebaseUser) {
      router.replace("/");
    }
  }, [firebaseUser, loading, router]);

  async function handleGoogle() {
    setFormError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace("/");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (mode === "signup") {
        await signUpWithEmail(email, password, fullName);
      } else {
        await signInWithEmail(email, password);
      }
      router.replace("/");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#faf8f5] text-[#181715] px-4 py-8">
      <div className="max-w-5xl w-full mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#6b655c] hover:text-[#181715]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>
      </div>

      <div className="w-full max-w-[410px] mx-auto space-y-6 py-8">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-[#181715] text-[#faf8f5] shadow-sm">
            <Terminal className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#181715]">
            {mode === "signin" ? "Sign in to Runmark" : "Create your account"}
          </h1>
          <p className="text-sm text-[#6b655c]">
            Evidence-backed root cause analysis for GitHub Actions.
          </p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-5">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={handleGoogle}
              disabled={submitting}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              Continue with Google
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#e6e1d7]" />
              <span className="mx-3 font-mono text-[10px] uppercase tracking-widest text-[#8c8579]">
                or with email
              </span>
              <div className="flex-grow border-t border-[#e6e1d7]" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#4a463f]">
                    Full Name
                  </label>
                  <Input
                    type="text"
                    placeholder="Arjya Dey"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#4a463f]">
                  Email
                </label>
                <Input
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#4a463f]">
                  Password
                </label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {formError && (
                <div className="rounded-md border border-[#f2cbc3] bg-[#fdf1ee] px-3 py-2 text-xs text-[#b93822]">
                  {formError}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting
                  ? "Authenticating..."
                  : mode === "signin"
                    ? "Sign In"
                    : "Create Account"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="text-center text-xs text-[#6b655c]">
              {mode === "signin" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    className="font-medium text-[#d95338] hover:underline"
                    onClick={() => {
                      setMode("signup");
                      setFormError(null);
                    }}
                  >
                    Create one
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    className="font-medium text-[#d95338] hover:underline"
                    onClick={() => {
                      setMode("signin");
                      setFormError(null);
                    }}
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-center font-mono text-[11px] text-[#7a7367] flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#286646]" />
          Verified server-side via Firebase Auth
        </p>
      </div>

      <footer className="text-center text-[11px] text-[#8c8579]">
        Runmark · Built by Arjya Dey
      </footer>
    </div>
  );
}
