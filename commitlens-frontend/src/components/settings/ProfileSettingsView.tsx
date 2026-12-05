"use client";

import { useState, useRef, type FormEvent } from "react";
import {
  User,
  Mail,
  Shield,
  Clock,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Info,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { toast } from "@/components/ui/Toast";
import { cn, formatFullDate } from "@/lib/utils";
import type { UserRole } from "@/lib/types";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

const ROLE_STYLES: Record<UserRole, string> = {
  ADMIN:
    "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/30",
  MEMBER:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30",
  VIEWER:
    "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-500/30",
};

function getInitials(displayName?: string | null, email?: string | null): string {
  const source = displayName?.trim() || email?.trim() || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function validateCurrentPassword(value: string): string | null {
  if (!value.trim()) return "Current password is required.";
  return null;
}

function validateNewPassword(
  value: string,
  currentPassword: string
): string | null {
  if (!value.trim()) return "New password is required.";
  if (value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) {
    return `New password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`;
  }
  if (currentPassword && value === currentPassword) {
    return "New password cannot be the same as the current password.";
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

export function ProfileSettingsView() {
  const { user, changePassword } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [touched, setTouched] = useState({
    currentPassword: false,
    newPassword: false,
    confirmNewPassword: false,
  });
  const [submitted, setSubmitted] = useState(false);

  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const currentPasswordError =
    touched.currentPassword || submitted
      ? validateCurrentPassword(currentPassword)
      : null;
  const newPasswordError =
    touched.newPassword || submitted
      ? validateNewPassword(newPassword, currentPassword)
      : null;
  const confirmPasswordError =
    touched.confirmNewPassword || submitted
      ? validateConfirmPassword(confirmNewPassword, newPassword)
      : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);

    const nextCurrentError = validateCurrentPassword(currentPassword);
    const nextNewError = validateNewPassword(newPassword, currentPassword);
    const nextConfirmError = validateConfirmPassword(
      confirmNewPassword,
      newPassword
    );

    if (nextCurrentError) {
      currentPasswordRef.current?.focus();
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
      const outcome = await changePassword({
        currentPassword,
        newPassword,
      });

      if (!outcome.ok && !outcome.sessionInvalidated) {
        const message = outcome.error ?? "Could not update your password.";
        setFormError(message);
        toast(message, "error");
      }
      // On success (or sessionInvalidated), AuthProvider clears state, shows toast, and redirects to /login
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 px-6 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <User size={18} className="text-indigo-600 dark:text-indigo-400" />
          <h1 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Profile &amp; Settings
          </h1>
        </div>
        <ThemeToggle />
      </header>

      {/* Main scrollable content */}
      <main className="custom-scrollbar flex-1 overflow-y-auto p-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          {/* Account Overview Card */}
          {user && (
            <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-6 shadow-xs">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-lg font-bold text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/30">
                    {getInitials(user.displayName, user.email)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                        {user.displayName}
                      </h2>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
                          ROLE_STYLES[user.role]
                        )}
                      >
                        <Shield size={11} aria-hidden="true" />
                        {user.role}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-zinc-500 dark:text-zinc-400">
                      {user.email}
                    </p>
                  </div>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-zinc-200 dark:border-zinc-800 pt-5 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <Mail size={13} aria-hidden="true" />
                    Email
                  </dt>
                  <dd className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {user.email}
                  </dd>
                </div>

                <div className="flex flex-col gap-1">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <Shield size={13} aria-hidden="true" />
                    Role
                  </dt>
                  <dd className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {user.role}
                  </dd>
                </div>

                <div className="flex flex-col gap-1">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <Clock size={13} aria-hidden="true" />
                    Last Login
                  </dt>
                  <dd className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {user.lastLoginAt ? formatFullDate(user.lastLoginAt) : "—"}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {/* Change Password Card */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-6 shadow-xs">
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 ring-1 ring-indigo-500/25">
                <KeyRound
                  size={18}
                  className="text-indigo-600 dark:text-indigo-400"
                />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Change Password
                </h2>
                <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                  Update your password to keep your account secure.
                </p>
              </div>
            </div>

            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-sky-200 dark:border-sky-500/20 bg-sky-50 dark:bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-800 dark:text-sky-300">
              <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                For your security, updating your password immediately signs you
                out of all active sessions and requires signing in again.
              </span>
            </div>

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
              className="flex max-w-md flex-col gap-4"
            >
              {/* Hidden username input helps password managers associate password changes */}
              {user?.email && (
                <input
                  type="email"
                  name="username"
                  autoComplete="username"
                  value={user.email}
                  readOnly
                  tabIndex={-1}
                  aria-hidden="true"
                  className="hidden"
                />
              )}

              {/* Current Password */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="current-password"
                  className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Current password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                    aria-hidden="true"
                  />
                  <input
                    ref={currentPasswordRef}
                    id="current-password"
                    name="currentPassword"
                    type={showCurrent ? "text" : "password"}
                    autoComplete="current-password"
                    enterKeyHint="next"
                    required
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    onBlur={() =>
                      setTouched((prev) => ({ ...prev, currentPassword: true }))
                    }
                    disabled={isSubmitting}
                    placeholder="Enter current password"
                    aria-invalid={currentPasswordError ? "true" : "false"}
                    aria-describedby={
                      currentPasswordError
                        ? "current-password-error"
                        : undefined
                    }
                    className={cn(
                      "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-10 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                      "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                      "disabled:cursor-not-allowed disabled:opacity-60",
                      currentPasswordError
                        ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                        : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((p) => !p)}
                    aria-label={
                      showCurrent
                        ? "Hide current password"
                        : "Show current password"
                    }
                    aria-pressed={showCurrent}
                    disabled={isSubmitting}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                  >
                    {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {currentPasswordError && (
                  <p
                    id="current-password-error"
                    className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle
                      size={13}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <span>{currentPasswordError}</span>
                  </p>
                )}
              </div>

              {/* New Password */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="change-new-password"
                  className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
                >
                  New password
                </label>
                <span
                  id="change-new-password-hint"
                  className="text-xs text-zinc-500 dark:text-zinc-400"
                >
                  Must be {MIN_PASSWORD_LENGTH}–{MAX_PASSWORD_LENGTH} characters
                  and different from your current password.
                </span>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                    aria-hidden="true"
                  />
                  <input
                    ref={newPasswordRef}
                    id="change-new-password"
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
                    placeholder="Enter new password"
                    aria-invalid={newPasswordError ? "true" : "false"}
                    aria-describedby={
                      newPasswordError
                        ? "change-new-password-hint change-new-password-error"
                        : "change-new-password-hint"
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
                    id="change-new-password-error"
                    className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle
                      size={13}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <span>{newPasswordError}</span>
                  </p>
                )}
              </div>

              {/* Confirm New Password */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="change-confirm-password"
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
                    id="change-confirm-password"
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
                      setTouched((prev) => ({
                        ...prev,
                        confirmNewPassword: true,
                      }))
                    }
                    disabled={isSubmitting}
                    placeholder="Re-enter new password"
                    aria-invalid={confirmPasswordError ? "true" : "false"}
                    aria-describedby={
                      confirmPasswordError
                        ? "change-confirm-password-error"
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
                    id="change-confirm-password-error"
                    className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle
                      size={13}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <span>{confirmPasswordError}</span>
                  </p>
                )}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Updating password…" : "Update Password"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
