import type { UserRole, UserStatus } from "@/lib/types";

export const EMAIL_MIN_LENGTH = 2;
export const EMAIL_MAX_LENGTH = 255;
export const DISPLAY_NAME_MIN_LENGTH = 3;
export const DISPLAY_NAME_MAX_LENGTH = 255;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const ALL_USER_ROLES: readonly UserRole[] = [
  "ADMIN",
  "MEMBER",
  "VIEWER",
] as const;

export const ALL_USER_STATUSES: readonly UserStatus[] = [
  "ACTIVE",
  "PENDING",
  "DISABLED",
] as const;

export const CREATE_USER_STATUSES: readonly Extract<
  UserStatus,
  "PENDING" | "ACTIVE"
>[] = ["PENDING", "ACTIVE"] as const;

export const CHANGEABLE_USER_STATUSES: readonly Extract<
  UserStatus,
  "ACTIVE" | "DISABLED"
>[] = ["ACTIVE", "DISABLED"] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Email is required.";
  if (trimmed.length < EMAIL_MIN_LENGTH || trimmed.length > EMAIL_MAX_LENGTH) {
    return `Email must be between ${EMAIL_MIN_LENGTH} and ${EMAIL_MAX_LENGTH} characters.`;
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address (e.g. name@company.com).";
  }
  return null;
}

export function validateDisplayName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Display name is required.";
  if (
    trimmed.length < DISPLAY_NAME_MIN_LENGTH ||
    trimmed.length > DISPLAY_NAME_MAX_LENGTH
  ) {
    return `Display name must be between ${DISPLAY_NAME_MIN_LENGTH} and ${DISPLAY_NAME_MAX_LENGTH} characters.`;
  }
  return null;
}

export function validatePassword(
  value: string,
  label = "Password"
): string | null {
  if (!value.trim()) return `${label} is required.`;
  if (value.length < PASSWORD_MIN_LENGTH || value.length > PASSWORD_MAX_LENGTH) {
    return `${label} must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`;
  }
  return null;
}

export function getUserInitials(
  displayName?: string | null,
  email?: string | null
): string {
  const source = displayName?.trim() || email?.trim() || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN:
    "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  MEMBER:
    "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30",
  VIEWER:
    "bg-zinc-500/12 text-zinc-700 dark:text-zinc-300 border-zinc-400/30 dark:border-zinc-700",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN: "Full administrative access, including user and specification management.",
  MEMBER: "Standard workspace access to analyze commits, Jira issues, and specifications.",
  VIEWER: "Read-only access to commit analysis and tracing views.",
};

export const STATUS_BADGE_STYLES: Record<UserStatus, string> = {
  ACTIVE:
    "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  PENDING:
    "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/30",
  DISABLED:
    "bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/30",
};

export const STATUS_DOT_STYLES: Record<UserStatus, string> = {
  ACTIVE: "bg-emerald-500",
  PENDING: "bg-amber-500",
  DISABLED: "bg-rose-500",
};
