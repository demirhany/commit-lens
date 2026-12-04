"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User as UserIcon,
} from "lucide-react";
import { NativeDialog } from "@/components/ui/NativeDialog";
import { Button } from "@/components/ui/Button";
import { createAdminUser, updateAdminUser } from "@/lib/adminUserApi";
import type { UserDto, UserRole, UserStatus } from "@/lib/types";
import { cn, formatApiError } from "@/lib/utils";
import {
  ALL_USER_ROLES,
  CREATE_USER_STATUSES,
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  ROLE_DESCRIPTIONS,
  normalizeEmail,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from "./userValidation";

// ─── Create User Modal ────────────────────────────────────────────────────────

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (user: UserDto) => void;
}

export function CreateUserModal({
  open,
  onClose,
  onCreated,
}: CreateUserModalProps) {
  const idPrefix = useId();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("MEMBER");
  const [status, setStatus] = useState<Extract<UserStatus, "PENDING" | "ACTIVE">>("PENDING");
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState({
    email: false,
    displayName: false,
    password: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const displayNameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const emailError = touched.email || submitted ? validateEmail(email) : null;
  const displayNameError =
    touched.displayName || submitted ? validateDisplayName(displayName) : null;
  const passwordError =
    touched.password || submitted ? validatePassword(password, "Password") : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);

    const nextEmailErr = validateEmail(email);
    const nextNameErr = validateDisplayName(displayName);
    const nextPasswordErr = validatePassword(password, "Password");

    if (nextEmailErr) {
      emailRef.current?.focus();
      return;
    }
    if (nextNameErr) {
      displayNameRef.current?.focus();
      return;
    }
    if (nextPasswordErr) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await createAdminUser({
        email: normalizeEmail(email),
        displayName: displayName.trim(),
        password,
        role,
        status,
      });

      if (!res.success || !res.data) {
        setFormError(formatApiError(res, "Could not create user."));
        return;
      }

      onCreated(res.data);
    } catch {
      setFormError("Network error — could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="Create User"
      subtitle="Add a new account and assign its initial role and activation status."
      size="md"
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-email`}
            className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Email address
          </label>
          <span
            id={`${idPrefix}-email-hint`}
            className="text-xs text-zinc-500 dark:text-zinc-400"
          >
            Must be unique and normalized to lowercase (max {EMAIL_MAX_LENGTH} characters).
          </span>
          <div className="relative">
            <Mail
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={emailRef}
              id={`${idPrefix}-email`}
              name="email"
              type="email"
              autoFocus
              required
              maxLength={EMAIL_MAX_LENGTH}
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError(null);
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              disabled={submitting}
              placeholder="name@company.com"
              aria-invalid={emailError ? "true" : "false"}
              aria-describedby={
                emailError
                  ? `${idPrefix}-email-hint ${idPrefix}-email-error`
                  : `${idPrefix}-email-hint`
              }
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
              id={`${idPrefix}-email-error`}
              className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
            >
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{emailError}</span>
            </p>
          )}
        </div>

        {/* Display Name */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-displayName`}
            className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Display name
          </label>
          <span
            id={`${idPrefix}-displayName-hint`}
            className="text-xs text-zinc-500 dark:text-zinc-400"
          >
            Between {DISPLAY_NAME_MIN_LENGTH} and {DISPLAY_NAME_MAX_LENGTH} characters.
          </span>
          <div className="relative">
            <UserIcon
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={displayNameRef}
              id={`${idPrefix}-displayName`}
              name="displayName"
              type="text"
              required
              minLength={DISPLAY_NAME_MIN_LENGTH}
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              autoComplete="off"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (formError) setFormError(null);
              }}
              onBlur={() =>
                setTouched((prev) => ({ ...prev, displayName: true }))
              }
              disabled={submitting}
              placeholder="Jane Doe"
              aria-invalid={displayNameError ? "true" : "false"}
              aria-describedby={
                displayNameError
                  ? `${idPrefix}-displayName-hint ${idPrefix}-displayName-error`
                  : `${idPrefix}-displayName-hint`
              }
              className={cn(
                "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                "disabled:cursor-not-allowed disabled:opacity-60",
                displayNameError
                  ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                  : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
              )}
            />
          </div>
          {displayNameError && (
            <p
              id={`${idPrefix}-displayName-error`}
              className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
            >
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{displayNameError}</span>
            </p>
          )}
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-password`}
            className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            {status === "PENDING" ? "Temporary password" : "Password"}
          </label>
          <span
            id={`${idPrefix}-password-hint`}
            className="text-xs text-zinc-500 dark:text-zinc-400"
          >
            Must be {PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters.
            {status === "PENDING"
              ? " The user will be required to change it on first sign-in."
              : ""}
          </span>
          <div className="relative">
            <Lock
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={passwordRef}
              id={`${idPrefix}-password`}
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={PASSWORD_MIN_LENGTH}
              maxLength={PASSWORD_MAX_LENGTH}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (formError) setFormError(null);
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              disabled={submitting}
              placeholder="Enter initial password"
              aria-invalid={passwordError ? "true" : "false"}
              aria-describedby={
                passwordError
                  ? `${idPrefix}-password-hint ${idPrefix}-password-error`
                  : `${idPrefix}-password-hint`
              }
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
              onClick={() => setShowPassword((p) => !p)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              disabled={submitting}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {passwordError && (
            <p
              id={`${idPrefix}-password-error`}
              className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
            >
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{passwordError}</span>
            </p>
          )}
        </div>

        {/* Role & Status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${idPrefix}-role`}
              className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Role
            </label>
            <select
              id={`${idPrefix}-role`}
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              disabled={submitting}
              className="h-10 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/70 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {ALL_USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              {ROLE_DESCRIPTIONS[role]}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${idPrefix}-status`}
              className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Initial status
            </label>
            <select
              id={`${idPrefix}-status`}
              name="status"
              value={status}
              onChange={(e) =>
                setStatus(
                  e.target.value as Extract<UserStatus, "PENDING" | "ACTIVE">
                )
              }
              disabled={submitting}
              className="h-10 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/70 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {CREATE_USER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === "PENDING" ? "PENDING (must set password)" : "ACTIVE"}
                </option>
              ))}
            </select>
            <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              {status === "PENDING"
                ? "Recommended: forces password activation before first session."
                : "Account can sign in immediately without changing password."}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-2 flex items-center justify-end gap-2.5 border-t border-zinc-200 dark:border-zinc-800 pt-4">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={submitting}
            disabled={submitting}
          >
            {submitting ? "Creating…" : "Create User"}
          </Button>
        </div>
      </form>
    </NativeDialog>
  );
}

// ─── Edit User Profile Modal ──────────────────────────────────────────────────

interface EditUserProfileModalProps {
  user: UserDto | null;
  isSelf: boolean;
  onClose: () => void;
  onUpdated: (user: UserDto) => void;
}

export function EditUserProfileModal({
  user,
  isSelf,
  onClose,
  onUpdated,
}: EditUserProfileModalProps) {
  const idPrefix = useId();
  const [email, setEmail] = useState(user?.email ?? "");
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [touched, setTouched] = useState({ email: false, displayName: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const displayNameRef = useRef<HTMLInputElement>(null);

  const emailChanged = user
    ? normalizeEmail(email) !== normalizeEmail(user.email)
    : false;
  const displayNameChanged = user
    ? displayName.trim() !== user.displayName.trim()
    : false;
  const hasChanges = emailChanged || displayNameChanged;

  const emailError = touched.email || submitted ? validateEmail(email) : null;
  const displayNameError =
    touched.displayName || submitted ? validateDisplayName(displayName) : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !hasChanges) return;

    setSubmitted(true);
    setFormError(null);

    const nextEmailErr = emailChanged ? validateEmail(email) : null;
    const nextNameErr = displayNameChanged
      ? validateDisplayName(displayName)
      : null;

    if (nextEmailErr) {
      emailRef.current?.focus();
      return;
    }
    if (nextNameErr) {
      displayNameRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const payload: { email?: string; displayName?: string } = {};
      if (emailChanged) payload.email = normalizeEmail(email);
      if (displayNameChanged) payload.displayName = displayName.trim();

      const res = await updateAdminUser(user.id, payload);
      if (!res.success || !res.data) {
        setFormError(formatApiError(res, "Could not update user profile."));
        return;
      }

      onUpdated(res.data);
    } catch {
      setFormError("Network error — could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <NativeDialog
      open={Boolean(user)}
      onClose={onClose}
      title={isSelf ? "Edit Your Profile" : "Edit User Profile"}
      subtitle={
        user
          ? `Update email or display name for ${user.displayName}.`
          : undefined
      }
      size="md"
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-edit-email`}
            className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Email address
          </label>
          <span
            id={`${idPrefix}-edit-email-hint`}
            className="text-xs text-zinc-500 dark:text-zinc-400"
          >
            Must be valid and unique (max {EMAIL_MAX_LENGTH} characters).
          </span>
          <div className="relative">
            <Mail
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={emailRef}
              id={`${idPrefix}-edit-email`}
              name="email"
              type="email"
              autoFocus
              required
              maxLength={EMAIL_MAX_LENGTH}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError(null);
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              disabled={submitting}
              aria-invalid={emailError ? "true" : "false"}
              aria-describedby={
                emailError
                  ? `${idPrefix}-edit-email-hint ${idPrefix}-edit-email-error`
                  : `${idPrefix}-edit-email-hint`
              }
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
              id={`${idPrefix}-edit-email-error`}
              className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
            >
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{emailError}</span>
            </p>
          )}
        </div>

        {/* Display Name */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-edit-displayName`}
            className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Display name
          </label>
          <span
            id={`${idPrefix}-edit-displayName-hint`}
            className="text-xs text-zinc-500 dark:text-zinc-400"
          >
            Between {DISPLAY_NAME_MIN_LENGTH} and {DISPLAY_NAME_MAX_LENGTH} characters.
          </span>
          <div className="relative">
            <UserIcon
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={displayNameRef}
              id={`${idPrefix}-edit-displayName`}
              name="displayName"
              type="text"
              required
              minLength={DISPLAY_NAME_MIN_LENGTH}
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (formError) setFormError(null);
              }}
              onBlur={() =>
                setTouched((prev) => ({ ...prev, displayName: true }))
              }
              disabled={submitting}
              aria-invalid={displayNameError ? "true" : "false"}
              aria-describedby={
                displayNameError
                  ? `${idPrefix}-edit-displayName-hint ${idPrefix}-edit-displayName-error`
                  : `${idPrefix}-edit-displayName-hint`
              }
              className={cn(
                "auth-input h-10 w-full rounded-lg border bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
                "transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
                "disabled:cursor-not-allowed disabled:opacity-60",
                displayNameError
                  ? "border-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20 focus:border-rose-500"
                  : "border-zinc-300 dark:border-zinc-700 focus:border-indigo-500"
              )}
            />
          </div>
          {displayNameError && (
            <p
              id={`${idPrefix}-edit-displayName-error`}
              className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
            >
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{displayNameError}</span>
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-4">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {!hasChanges ? "Modify email or display name to save." : ""}
          </span>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={submitting}
              disabled={submitting || !hasChanges}
            >
              {submitting ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </div>
      </form>
    </NativeDialog>
  );
}
