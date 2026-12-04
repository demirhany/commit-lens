import type { Metadata } from "next";
import { Suspense } from "react";
import { GitCommitHorizontal } from "lucide-react";
import { GuestRoute } from "@/components/auth/AuthGuard";
import { ActivatePasswordForm } from "@/components/auth/ActivatePasswordForm";

export const metadata: Metadata = {
  title: "Activate Password",
  description: "Set your permanent password to activate your CommitLens account.",
};

export default function ActivatePasswordPage() {
  return (
    <GuestRoute>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
            <GitCommitHorizontal
              size={24}
              className="text-indigo-500 animate-pulse"
            />
          </div>
        }
      >
        <ActivatePasswordForm />
      </Suspense>
    </GuestRoute>
  );
}
