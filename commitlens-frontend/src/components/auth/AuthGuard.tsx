"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { GitCommitHorizontal } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/components/ui/Toast";

function AuthLoadingScreen({ label = "Checking session…" }: { label?: string }) {
  return (
    <div
      className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
      role="status"
      aria-live="polite"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
        <GitCommitHorizontal size={22} className="text-indigo-600 dark:text-indigo-400 animate-pulse" />
      </div>
      <div className="flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
        <span>{label}</span>
      </div>
    </div>
  );
}

/**
 * Protects private application routes.
 * Waits for /api/user/me hydration before rendering or redirecting to /login.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <AuthLoadingScreen label="Redirecting to sign in…" />;
  }

  return <>{children}</>;
}

/**
 * Restricts guest-only routes (such as /login) so already-authenticated ACTIVE
 * users are redirected directly to the main workspace.
 */
export function GuestRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/workspace");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <AuthLoadingScreen label="Redirecting to workspace…" />;
  }

  return <>{children}</>;
}

/**
 * Restricts /admin/* routes to authenticated users with role === "ADMIN".
 * Non-admin authenticated users are redirected to /workspace with feedback.
 */
export function AdminRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, isAdmin } = useAuth();
  const router = useRouter();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!isAdmin) {
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        toast("Access denied — administrator privileges required.", "error");
      }
      router.replace("/workspace");
    }
  }, [isLoading, isAuthenticated, isAdmin, router]);

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated || !isAdmin) {
    return <AuthLoadingScreen label="Redirecting…" />;
  }

  return <>{children}</>;
}
