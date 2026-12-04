"use client";

import { useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  KeyRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { toast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Please enter your email address.";
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter an email address in the format you@example.com.";
  }
  return null;
}

function validateTemporaryPassword(value: string): string | null {
  if (!value.trim()) return "Please enter your temporary password.";
  return null;
}

function validateNewPassword(
  value: string,
  temporaryPassword: string
): string | null {
  if (!value.trim()) return "Please enter a new password.";
  if (value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) {
    return `New password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`;
  }
  if (temporaryPassword && value === temporaryPassword) {
    return "New password cannot be the same as the temporary password.";
  }
  return null;
}

function validateConfirmPassword(
  value: string,
  newPassword: string
): string | null {
  if (!value.trim()) return "Please confirm your new password.";
  if (value !== newPassword) {
    return "New password and confirmation do not match.";
  }
  return null;
}

export function ActivatePasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activatePassword } = useAuth();

  const initialEmail = searchParams.get("email") ?? "";

  const [email, setEmail] = useState(initialEmail);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [showTemporary, setShowTemporary] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [touched, setTouched] = useState({
    email: false,
    temporaryPassword: false,
    newPassword: false,
    confirmNewPassword: false,
  });
  const [submitted, setSubmitted] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const tempPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const emailError =
    touched.email || submitted ? validateEmail(email) : null;
  const tempPasswordError =
    touched.temporaryPassword || submitted
      ? validateTemporaryPassword(temporaryPassword)
      : null;
  const newPasswordError =
    touched.newPassword || submitted
      ? validateNewPassword(newPassword, temporaryPassword)
      : null;
  const confirmPasswordError =
    touched.confirmNewPassword || submitted
      ? validateConfirmPassword(confirmNewPassword, newPassword)
      : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);

    const nextEmailError = validateEmail(email);
    const nextTempError = validateTemporaryPassword(temporaryPassword);
    const nextNewError = validateNewPassword(newPassword, temporaryPassword);
    const nextConfirmError = validateConfirmPassword(
      confirmNewPassword,
      newPassword
    );

    if (nextEmailError) {
      emailRef.current?.focus();
      return;
    }
    if (nextTempError) {
      tempPasswordRef.current?.focus();
      return;
    }
    if (nextNewError) {
      newPasswordRef.current?.focus();
      return;
    }
    if (nextConfirmError) {
      confirmPasswordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await activatePassword({
        email: email.trim(),
        temporaryPassword,
        newPassword,
      });

      if (!outcome.ok || !outcome.user) {
        const message = outcome.error ?? "Could not activate your password.";
        setFormError(message);
        toast(message, "error");
        return;
      }

      toast("Password activated. Welcome to CommitLens!", "success");
      router.replace("/workspace");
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

      <main className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm ring-1 ring-indigo-500/20">
            <KeyRound
              size={22}
              className="text-indigo-600 dark:text-indigo-400"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Activate Your Account
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            Replace your temporary password with a permanent one to continue
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/90 p-6 sm:p-8 shadow-xl shadow-zinc-900/5 dark:shadow-black/40 backdrop-blur-md">
          {formError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
            >
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-4"
          >
            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="activate-email"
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
                  ref={emailRef}
                  id="activate-email"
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
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, email: true }))
                  }
                  disabled={isSubmitting}
                  placeholder="you@example.com"
                  aria-invalid={emailError ? "true" : "false"}
                  aria-describedby={emailError ? "activate-email-error" : undefined}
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
                  id="activate-email-error"
                  className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{emailError}</span>
                </p>
              )}
            </div>

            {/* Temporary Password */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="temporary-password"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Temporary password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  ref={tempPasswordRef}
                  id="temporary-password"
                  name="temporaryPassword"
                  type={showTemporary ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="next"
                  required
                  value={temporaryPassword}
                  onChange={(e) => {
                    setTemporaryPassword(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, temporaryPassword: true }))
                  }
                  disabled={isSubmitting}
                  placeholder="Enter temporary password"
                  aria-invalid={tempPasswordError ? "true" : "false"}
                  aria-describedby={
                    tempPasswordError ? "temporary-password-error" : undefined
                  }
                  className={cn(
                    "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-10 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                    "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    tempPasswordError
                      ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                      : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowTemporary((p) => !p)}
                  aria-label={
                    showTemporary
                      ? "Hide temporary password"
                      : "Show temporary password"
                  }
                  aria-pressed={showTemporary}
                  disabled={isSubmitting}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  {showTemporary ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {tempPasswordError && (
                <p
                  id="temporary-password-error"
                  className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{tempPasswordError}</span>
                </p>
              )}
            </div>

            {/* New Password */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="activate-new-password"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                New password
              </label>
              <span
                id="activate-new-password-hint"
                className="text-xs text-zinc-500 dark:text-zinc-400"
              >
                Must be {MIN_PASSWORD_LENGTH}–{MAX_PASSWORD_LENGTH} characters and
                different from your temporary password.
              </span>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  ref={newPasswordRef}
                  id="activate-new-password"
                  name="newPassword"
                  type={showNew ? "text" : "password"}
                  autoComplete="new-password"
                  enterKeyHint="next"
                  minLength={MIN_PASSWORD_LENGTH}
                  maxLength={MAX_PASSWORD_LENGTH}
                  required
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, newPassword: true }))
                  }
                  disabled={isSubmitting}
                  placeholder="Create a permanent password"
                  aria-invalid={newPasswordError ? "true" : "false"}
                  aria-describedby={
                    newPasswordError
                      ? "activate-new-password-hint activate-new-password-error"
                      : "activate-new-password-hint"
                  }
                  className={cn(
                    "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-10 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                    "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    newPasswordError
                      ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                      : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((p) => !p)}
                  aria-label={
                    showNew ? "Hide new password" : "Show new password"
                  }
                  aria-pressed={showNew}
                  disabled={isSubmitting}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {newPasswordError && (
                <p
                  id="activate-new-password-error"
                  className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{newPasswordError}</span>
                </p>
              )}
            </div>

            {/* Confirm New Password */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="activate-confirm-password"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Confirm new password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  ref={confirmPasswordRef}
                  id="activate-confirm-password"
                  name="confirmNewPassword"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  minLength={MIN_PASSWORD_LENGTH}
                  maxLength={MAX_PASSWORD_LENGTH}
                  required
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, confirmNewPassword: true }))
                  }
                  disabled={isSubmitting}
                  placeholder="Re-enter your new password"
                  aria-invalid={confirmPasswordError ? "true" : "false"}
                  aria-describedby={
                    confirmPasswordError
                      ? "activate-confirm-password-error"
                      : undefined
                  }
                  className={cn(
                    "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-10 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                    "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    confirmPasswordError
                      ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                      : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  aria-label={
                    showConfirm
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirm}
                  disabled={isSubmitting}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirmPasswordError && (
                <p
                  id="activate-confirm-password-error"
                  className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{confirmPasswordError}</span>
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              className="mt-2 w-full justify-center"
            >
              {isSubmitting ? "Activating account…" : "Activate Password"}
            </Button>
          </form>
        </div>

        <div className="mt-6 flex justify-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400 transition-colors"
          >
            <ArrowLeft size={13} />
            Back to Sign In
          </Link>
        </div>
      </main>
    </div>
  );
}
