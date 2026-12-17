"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";

function GitHubCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeWorkspace, getToken, loading } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;

    const installationIdStr = searchParams.get("installation_id");
    const stateWorkspaceId = searchParams.get("state");
    const targetWorkspaceId = stateWorkspaceId || activeWorkspace?.id;

    if (!installationIdStr) {
      setError("Missing installation_id from GitHub callback.");
      return;
    }
    if (!targetWorkspaceId) {
      setError("No active workspace found to link this installation.");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        if (!token) {
          router.replace("/login");
          return;
        }
        await api.connectGitHubInstallation(
          token,
          targetWorkspaceId,
          Number(installationIdStr)
        );
        if (!cancelled) {
          router.replace("/repos");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to link GitHub installation."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, getToken, loading, router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#090a0e] p-6">
      <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-[#111319] p-6 text-center space-y-3">
        {error ? (
          <>
            <p className="text-sm font-medium text-rose-400">
              GitHub Connection Failed
            </p>
            <p className="text-xs text-zinc-400">{error}</p>
            <button
              type="button"
              onClick={() => router.replace("/repos")}
              className="mt-2 inline-flex items-center justify-center rounded-lg bg-zinc-800 px-4 py-2 text-xs text-zinc-100 hover:bg-zinc-700"
            >
              Back to Repositories
            </button>
          </>
        ) : (
          <>
            <div className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
            <p className="text-sm font-medium text-zinc-100">
              Linking GitHub App & syncing repositories...
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function GitHubCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#090a0e] text-xs text-zinc-400">
          Loading...
        </div>
      }
    >
      <GitHubCallbackInner />
    </Suspense>
  );
}
