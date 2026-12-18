"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { getFirebaseAuth, signOutUser } from "@/lib/firebase";
import {
  api,
  type UserOut,
  type WorkspaceSummary,
} from "@/lib/api";
import {
  DEMO_STORAGE_KEY,
  DEMO_TOKEN,
  DEMO_USER,
  DEMO_WORKSPACE,
  demoStore,
} from "@/lib/demo-store";

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  user: UserOut | null;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  isDemo: boolean;
  isAuthenticated: boolean;
  demoRevision: number;
  setActiveWorkspaceId: (id: string) => void;
  enterDemo: () => void;
  exitDemo: () => void;
  getToken: () => Promise<string | null>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const WORKSPACE_STORAGE_KEY = "runmark_active_workspace_id";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserOut | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string | null>(
    null
  );
  const [isDemo, setIsDemo] = useState(false);
  const [demoRevision, setDemoRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const setActiveWorkspaceId = useCallback((id: string) => {
    setActiveWorkspaceIdState(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, id);
    }
  }, []);

  const enterDemo = useCallback(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(DEMO_STORAGE_KEY, "1");
    }
    setIsDemo(true);
    setError(null);
    setUser(DEMO_USER);
    setWorkspaces([DEMO_WORKSPACE]);
    setActiveWorkspaceIdState(DEMO_WORKSPACE.id);
    setLoading(false);
  }, []);

  const exitDemo = useCallback(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
    }
    demoStore.reset();
    setIsDemo(false);
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspaceIdState(null);
  }, []);

  useEffect(() => {
    if (!isDemo) return;
    return demoStore.subscribe(() => setDemoRevision((r) => r + 1));
  }, [isDemo]);

  const syncWithBackend = useCallback(
    async (fbUser: FirebaseUser) => {
      setError(null);
      const token = await fbUser.getIdToken();
      const session = await api.syncSession(token);
      setUser(session.user);
      setWorkspaces(session.workspaces);

      const savedId =
        typeof window !== "undefined"
          ? window.localStorage.getItem(WORKSPACE_STORAGE_KEY)
          : null;
      const validSaved = session.workspaces.find((w) => w.id === savedId);
      const fallback = session.workspaces[0]?.id ?? null;
      setActiveWorkspaceIdState(validSaved ? validSaved.id : fallback);
    },
    []
  );

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        const savedDemo =
          typeof window !== "undefined" &&
          window.sessionStorage.getItem(DEMO_STORAGE_KEY) === "1";
        if (savedDemo) {
          setIsDemo(true);
          setUser(DEMO_USER);
          setWorkspaces([DEMO_WORKSPACE]);
          setActiveWorkspaceIdState(DEMO_WORKSPACE.id);
          setLoading(false);
          return;
        }
        setIsDemo(false);
        setUser(null);
        setWorkspaces([]);
        setActiveWorkspaceIdState(null);
        setLoading(false);
        return;
      }

      // Real Firebase sign-in exits demo mode
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
      }
      setIsDemo(false);
      try {
        await syncWithBackend(fbUser);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to sync session with API"
        );
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [syncWithBackend]);

  const getToken = useCallback(async () => {
    if (firebaseUser) return firebaseUser.getIdToken();
    if (isDemo) return DEMO_TOKEN;
    return null;
  }, [firebaseUser, isDemo]);

  const refreshSession = useCallback(async () => {
    if (!firebaseUser) return;
    await syncWithBackend(firebaseUser);
  }, [firebaseUser, syncWithBackend]);

  const logout = useCallback(async () => {
    if (isDemo && !firebaseUser) {
      exitDemo();
      return;
    }
    await signOutUser();
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspaceIdState(null);
  }, [exitDemo, firebaseUser, isDemo]);

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;
  const isAuthenticated = Boolean(firebaseUser) || isDemo;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        user,
        workspaces,
        activeWorkspace,
        isDemo,
        isAuthenticated,
        demoRevision,
        setActiveWorkspaceId,
        enterDemo,
        exitDemo,
        getToken,
        refreshSession,
        logout,
        loading,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
