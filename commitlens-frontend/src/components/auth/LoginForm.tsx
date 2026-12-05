"use client";

import { useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GitCommitHorizontal,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
  Mail,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { toast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Please enter your email address.";
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter an email address in the format you@example.com.";
  }
  return null;
}

function validatePassword(value: string): string | null {
  if (!value.trim()) {
    return "Please enter your password.";
  }
  return null;
}

export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Track field interaction so validation errors only appear after blur or submit
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const emailError =
    touched.email || submitted ? validateEmail(email) : null;
  const passwordError =
    touched.password || submitted ? validatePassword(password) : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);

    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password);

    if (nextEmailError) {
      emailInputRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      passwordInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await login({
        email: email.trim(),
        password,
      });

      if (!outcome.ok || !outcome.user) {
        const message = outcome.error ?? "Invalid email or password.";
        setFormError(message);
        toast(message, "error");
        return;
      }

      if (outcome.user.status === "PENDING") {
        toast("Please set a permanent password to activate your account.", "info");
        router.replace(
          `/activate-password?email=${encodeURIComponent(outcome.user.email)}`
        );
        return;
      }

      if (outcome.user.status === "ACTIVE") {
        router.replace("/workspace");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-zinc-50 dark:bg-zinc-950 px-4 py-12 text-zinc-900 dark:text-zinc-100 transition-colors">
      {/* Subtle background grid & glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-40"
        style={{
          backgroundImage: `
            linear-gradient(rgba(99,102,241,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.06) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[380px] w-[580px] rounded-full bg-indigo-500/10 blur-[110px]" />

      {/* Top-right Theme Toggle */}
      <div className="absolute right-5 top-5 z-10">
        <ThemeToggle />
      </div>

      {/* Main Auth Card */}
      <main className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link
            href="/"
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm ring-1 ring-indigo-500/20 transition-transform hover:scale-105"
            aria-label="CommitLens Home"
          >
            <GitCommitHorizontal
              size={24}
              className="text-indigo-600 dark:text-indigo-400"
            />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Sign in to CommitLens
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            Enter your credentials to access your workspace
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/90 p-6 sm:p-8 shadow-xl shadow-zinc-900/5 dark:shadow-black/40 backdrop-blur-md">
          {formError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {/* Email field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="email"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  ref={emailInputRef}
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  disabled={isSubmitting}
                  placeholder="you@example.com"
                  aria-invalid={emailError ? "true" : "false"}
                  aria-describedby={emailError ? "email-error" : undefined}
                  className={cn(
                    "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                    "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    emailError
                      ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                      : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
                  )}
                />
              </div>
              {emailError && (
                <p
                  id="email-error"
                  className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{emailError}</span>
                </p>
              )}
            </div>

            {/* Password field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="password"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  ref={passwordInputRef}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, password: true }))
                  }
                  disabled={isSubmitting}
                  placeholder="Enter your password"
                  aria-invalid={passwordError ? "true" : "false"}
                  aria-describedby={passwordError ? "password-error" : undefined}
                  className={cn(
                    "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-10 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                    "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    passwordError
                      ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                      : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={isSubmitting}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passwordError && (
                <p
                  id="password-error"
                  className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{passwordError}</span>
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              className="mt-1 w-full justify-center"
            >
              {isSubmitting ? "Signing in…" : "Sign In"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-500">
          Need an account? Contact your CommitLens administrator.
        </p>
      </main>
    </div>
  );
}
