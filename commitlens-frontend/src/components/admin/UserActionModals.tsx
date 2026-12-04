"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { NativeDialog } from "@/components/ui/NativeDialog";
import { Button } from "@/components/ui/Button";
import {
  changeAdminUserRole,
  changeAdminUserStatus,
  deleteAdminUser,
  resetAdminUserPassword,
} from "@/lib/adminUserApi";
import type { UserDto, UserRole, UserStatus } from "@/lib/types";
import { cn, formatApiError } from "@/lib/utils";
import {
  ALL_USER_ROLES,
  CHANGEABLE_USER_STATUSES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  ROLE_DESCRIPTIONS,
  STATUS_BADGE_STYLES,
  validatePassword,
} from "./userValidation";

// ─── Reset Password Modal ─────────────────────────────────────────────────────

interface ResetPasswordModalProps {
  user: UserDto | null;
  onClose: () => void;
  onSuccess: (updated: UserDto) => void;
}

export function ResetPasswordModal({
  user,
  onClose,
  onSuccess,
}: ResetPasswordModalProps) {
  const idPrefix = useId();
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const passwordError =
    touched || submitted ? validatePassword(newPassword, "New password") : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setSubmitted(true);
    setFormError(null);

    const err = validatePassword(newPassword, "New password");
    if (err) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetAdminUserPassword(user.id, { newPassword });
      if (!res.success || !res.data) {
        setFormError(formatApiError(res, "Could not reset password."));
        return;
      }
      onSuccess(res.data);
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
      title="Reset User Password"
      subtitle={user ? `${user.displayName} (${user.email})` : undefined}
      size="sm"
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3.5 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span>
            Resetting this password will revert the account status to{" "}
            <strong className="font-semibold">PENDING</strong> (requiring a
            password change on next sign-in) and{" "}
            <strong className="font-semibold">
              immediately log the user out of all active sessions
            </strong>
            .
          </span>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-reset-password`}
            className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            New temporary password
          </label>
          <span
            id={`${idPrefix}-reset-password-hint`}
            className="text-xs text-zinc-500 dark:text-zinc-400"
          >
            Must be {PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters.
          </span>
          <div className="relative">
            <Lock
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={passwordRef}
              id={`${idPrefix}-reset-password`}
              name="newPassword"
              type={showPassword ? "text" : "password"}
              autoFocus
              required
              minLength={PASSWORD_MIN_LENGTH}
              maxLength={PASSWORD_MAX_LENGTH}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (formError) setFormError(null);
              }}
              onBlur={() => setTouched(true)}
              disabled={submitting}
              placeholder="Enter temporary password"
              aria-invalid={passwordError ? "true" : "false"}
              aria-describedby={
                passwordError
                  ? `${idPrefix}-reset-password-hint ${idPrefix}-reset-password-error`
                  : `${idPrefix}-reset-password-hint`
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
              id={`${idPrefix}-reset-password-error`}
              className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
            >
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{passwordError}</span>
            </p>
          )}
        </div>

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
            variant="danger"
            size="md"
            isLoading={submitting}
            disabled={submitting}
          >
            {submitting ? "Resetting…" : "Reset Password"}
          </Button>
        </div>
      </form>
    </NativeDialog>
  );
}

// ─── Change Status Modal ──────────────────────────────────────────────────────

interface ChangeStatusModalProps {
  user: UserDto | null;
  onClose: () => void;
  onSuccess: (updated: UserDto) => void;
}

export function ChangeStatusModal({
  user,
  onClose,
  onSuccess,
}: ChangeStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<
    Extract<UserStatus, "ACTIVE" | "DISABLED">
  >(user?.status === "DISABLED" ? "DISABLED" : "ACTIVE");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isUnchanged = user ? selectedStatus === user.status : true;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || isUnchanged) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const res = await changeAdminUserStatus(user.id, {
        newStatus: selectedStatus,
      });
      if (!res.success || !res.data) {
        setFormError(formatApiError(res, "Could not update user status."));
        return;
      }
      onSuccess(res.data);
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
      title="Change Account Status"
      subtitle={user ? `${user.displayName} (${user.email})` : undefined}
      size="sm"
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {user && (
          <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3.5 py-2.5 text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">
              Current status
            </span>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold tracking-wide",
                STATUS_BADGE_STYLES[user.status]
              )}
            >
              {user.status}
            </span>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Select new status
          </legend>
          <p className="mb-1 text-xs text-zinc-500 dark:text-zinc-400">
            Accounts can only be set to ACTIVE or DISABLED manually. PENDING is
            assigned automatically on creation or password reset.
          </p>
          {CHANGEABLE_USER_STATUSES.map((option) => {
            const checked = selectedStatus === option;
            const isCurrent = user?.status === option;
            return (
              <label
                key={option}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                  checked
                    ? "border-indigo-500/60 bg-indigo-500/5 dark:bg-indigo-500/10"
                    : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                )}
              >
                <input
                  type="radio"
                  name="newStatus"
                  value={option}
                  checked={checked}
                  onChange={() => {
                    setSelectedStatus(option);
                    if (formError) setFormError(null);
                  }}
                  disabled={submitting}
                  className="mt-0.5 accent-indigo-600"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {option}
                    </span>
                    {isCurrent && (
                      <span className="rounded bg-zinc-200/80 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {option === "ACTIVE"
                      ? "User can sign in and access CommitLens normally."
                      : "Blocks sign-in and immediately revokes all active sessions."}
                  </p>
                </div>
              </label>
            );
          })}
        </fieldset>

        {selectedStatus === "DISABLED" && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3.5 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            <AlertTriangle
              size={15}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              Disabling this account{" "}
              <strong className="font-semibold">
                immediately revokes all active sessions
              </strong>{" "}
              for this user.
            </span>
          </div>
        )}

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
            variant={selectedStatus === "DISABLED" ? "danger" : "primary"}
            size="md"
            isLoading={submitting}
            disabled={submitting || isUnchanged}
          >
            {submitting
              ? "Updating…"
              : selectedStatus === "DISABLED"
                ? "Disable Account"
                : "Activate Account"}
          </Button>
        </div>
      </form>
    </NativeDialog>
  );
}

// ─── Change Role Modal ────────────────────────────────────────────────────────

interface ChangeRoleModalProps {
  user: UserDto | null;
  onClose: () => void;
  onSuccess: (updated: UserDto) => void;
}

export function ChangeRoleModal({
  user,
  onClose,
  onSuccess,
}: ChangeRoleModalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    user?.role ?? "MEMBER"
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isUnchanged = user ? selectedRole === user.role : true;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || isUnchanged) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const res = await changeAdminUserRole(user.id, {
        newRole: selectedRole,
      });
      if (!res.success || !res.data) {
        setFormError(formatApiError(res, "Could not update user role."));
        return;
      }
      onSuccess(res.data);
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
      title="Change User Role"
      subtitle={user ? `${user.displayName} (${user.email})` : undefined}
      size="sm"
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3.5 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
          <ShieldAlert
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span>
            <strong className="font-semibold">Any role change</strong>{" "}
            immediately revokes all active sessions for this user so their
            permissions refresh cleanly on next login.
          </span>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Select new role
          </legend>
          {ALL_USER_ROLES.map((roleOption) => {
            const checked = selectedRole === roleOption;
            const isCurrent = user?.role === roleOption;
            return (
              <label
                key={roleOption}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                  checked
                    ? "border-indigo-500/60 bg-indigo-500/5 dark:bg-indigo-500/10"
                    : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                )}
              >
                <input
                  type="radio"
                  name="newRole"
                  value={roleOption}
                  checked={checked}
                  onChange={() => {
                    setSelectedRole(roleOption);
                    if (formError) setFormError(null);
                  }}
                  disabled={submitting}
                  className="mt-0.5 accent-indigo-600"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {roleOption}
                    </span>
                    {isCurrent && (
                      <span className="rounded bg-zinc-200/80 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {ROLE_DESCRIPTIONS[roleOption]}
                  </p>
                </div>
              </label>
            );
          })}
        </fieldset>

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
            disabled={submitting || isUnchanged}
          >
            {submitting ? "Updating…" : "Change Role"}
          </Button>
        </div>
      </form>
    </NativeDialog>
  );
}

// ─── Delete User Modal ────────────────────────────────────────────────────────

interface DeleteUserModalProps {
  user: UserDto | null;
  onClose: () => void;
  onDeleted: (deletedUser: UserDto) => void;
}

export function DeleteUserModal({
  user,
  onClose,
  onDeleted,
}: DeleteUserModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleConfirmDelete() {
    if (!user) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await deleteAdminUser(user.id);
      if (!res.success) {
        setFormError(formatApiError(res, "Could not delete user."));
        return;
      }
      onDeleted(user);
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
      title="Delete User Account"
      subtitle={user ? `${user.displayName} (${user.email})` : undefined}
      size="sm"
      preventClose={submitting}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-xs leading-relaxed text-rose-800 dark:text-rose-300">
          <Trash2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            This user will be{" "}
            <strong className="font-semibold">soft-deleted</strong> (removed
            from active users and disabled) and{" "}
            <strong className="font-semibold">
              all active sessions will be terminated immediately
            </strong>
            .
          </span>
        </div>

        {user && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
              {user.displayName}
            </strong>
            ? They will no longer be able to access CommitLens.
          </p>
        )}

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="mt-2 flex items-center justify-end gap-2.5 border-t border-zinc-200 dark:border-zinc-800 pt-4">
          {/* Safe action receives autofocus in destructive confirmations */}
          <Button
            type="button"
            variant="outline"
            size="md"
            autoFocus
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            isLoading={submitting}
            disabled={submitting}
            onClick={handleConfirmDelete}
          >
            {submitting ? "Deleting…" : "Delete User"}
          </Button>
        </div>
      </div>
    </NativeDialog>
  );
}
