"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  KeyRound,
  Pencil,
  Power,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { toast } from "@/components/ui/Toast";
import { fetchAdminUsers } from "@/lib/adminUserApi";
import type { UserDto, UserRole, UserStatus } from "@/lib/types";
import {
  cn,
  formatApiError,
  formatFullDate,
  formatRelativeDate,
} from "@/lib/utils";
import {
  ALL_USER_ROLES,
  ALL_USER_STATUSES,
  ROLE_BADGE_STYLES,
  STATUS_BADGE_STYLES,
  STATUS_DOT_STYLES,
  getUserInitials,
} from "./userValidation";
import { CreateUserModal, EditUserProfileModal } from "./UserFormModals";
import {
  ChangeRoleModal,
  ChangeStatusModal,
  DeleteUserModal,
  ResetPasswordModal,
} from "./UserActionModals";

type RoleFilter = "ALL" | UserRole;
type StatusFilter = "ALL" | UserStatus;

function ActionIconButton({
  label,
  tooltip,
  disabled,
  danger,
  onClick,
  children,
}: {
  label: string;
  tooltip: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  // Wrapping in <span> guarantees the native title tooltip still appears when the button is disabled
  return (
    <span title={tooltip} className="inline-flex">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg border border-transparent transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60",
          disabled
            ? "cursor-not-allowed opacity-35 text-zinc-400 dark:text-zinc-600"
            : danger
              ? "cursor-pointer text-zinc-500 dark:text-zinc-400 hover:border-rose-200 dark:hover:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
              : "cursor-pointer text-zinc-500 dark:text-zinc-400 hover:border-zinc-200 dark:hover:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
        )}
      >
        {children}
      </button>
    </span>
  );
}

function UsersTableSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80">
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900 px-5 py-3">
        <Skeleton className="h-4 w-48 bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="grid grid-cols-[1.4fr_1.4fr_0.7fr_0.8fr_0.9fr_180px] items-center gap-4 px-5 py-3.5"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <Skeleton className="h-4 w-28 bg-zinc-200 dark:bg-zinc-800" />
            </div>
            <Skeleton className="h-4 w-44 bg-zinc-200 dark:bg-zinc-800" />
            <Skeleton className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            <Skeleton className="h-5 w-20 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            <Skeleton className="h-4 w-24 bg-zinc-200 dark:bg-zinc-800" />
            <div className="flex justify-end gap-1.5">
              {Array.from({ length: 5 }).map((__, bIdx) => (
                <Skeleton
                  key={bIdx}
                  className="h-8 w-8 rounded-lg bg-zinc-200 dark:bg-zinc-800"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminUsersView() {
  const { user: currentUser, refreshUser } = useAuth();

  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Client-side search & filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  // Modal states
  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [resettingUser, setResettingUser] = useState<UserDto | null>(null);
  const [statusUser, setStatusUser] = useState<UserDto | null>(null);
  const [roleUser, setRoleUser] = useState<UserDto | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserDto | null>(null);

  const loadUsers = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await fetchAdminUsers();
      if (!res.success || !res.data) {
        setError(formatApiError(res, "Failed to load users."));
        return;
      }
      setUsers(res.data);
    } catch {
      setError("Network error — could not reach the server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchAdminUsers();
        if (!active) return;
        if (!res.success || !res.data) {
          setError(formatApiError(res, "Failed to load users."));
          return;
        }
        setUsers(res.data);
      } catch {
        if (active) {
          setError("Network error — could not reach the server.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Count of remaining ACTIVE ADMIN users for last-active-admin protection
  const activeAdminCount = useMemo(
    () =>
      users.filter((u) => u.role === "ADMIN" && u.status === "ACTIVE").length,
    [users]
  );

  // Client-side search + role/status filtering
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
      if (q) {
        const matchesName = u.displayName.toLowerCase().includes(q);
        const matchesEmail = u.email.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail) return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    roleFilter !== "ALL" ||
    statusFilter !== "ALL";

  const clearFilters = () => {
    setSearchQuery("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
  };

  // State updaters after successful mutations
  const handleUserCreated = (created: UserDto) => {
    setCreateOpen(false);
    setUsers((prev) => [created, ...prev]);
    toast(`User "${created.displayName}" created.`, "success");
  };

  const handleUserUpdated = (updated: UserDto) => {
    setEditingUser(null);
    setUsers((prev) =>
      prev.map((u) => (u.id === updated.id ? updated : u))
    );
    toast(`Profile updated for "${updated.displayName}".`, "success");
    if (currentUser && updated.id === currentUser.id) {
      void refreshUser();
    }
  };

  const handlePasswordReset = (updated: UserDto) => {
    setResettingUser(null);
    setUsers((prev) =>
      prev.map((u) => (u.id === updated.id ? updated : u))
    );
    toast(
      `Password reset for "${updated.displayName}". Status is now PENDING and active sessions were revoked.`,
      "success"
    );
  };

  const handleStatusChanged = (updated: UserDto) => {
    setStatusUser(null);
    setUsers((prev) =>
      prev.map((u) => (u.id === updated.id ? updated : u))
    );
    toast(
      updated.status === "DISABLED"
        ? `"${updated.displayName}" was disabled and all active sessions were revoked.`
        : `"${updated.displayName}" is now ACTIVE.`,
      "success"
    );
  };

  const handleRoleChanged = (updated: UserDto) => {
    setRoleUser(null);
    setUsers((prev) =>
      prev.map((u) => (u.id === updated.id ? updated : u))
    );
    toast(
      `"${updated.displayName}" role changed to ${updated.role}. Active sessions were revoked.`,
      "success"
    );
  };

  const handleUserDeleted = (deleted: UserDto) => {
    setDeletingUser(null);
    setUsers((prev) => prev.filter((u) => u.id !== deleted.id));
    toast(
      `"${deleted.displayName}" was deleted and all active sessions were terminated.`,
      "success"
    );
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/85 px-6 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <Users
            size={18}
            className="shrink-0 text-indigo-600 dark:text-indigo-400"
            aria-hidden="true"
          />
          <h1 className="truncate text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            User Management
          </h1>
          {!loading && !error && (
            <span className="hidden sm:inline-flex items-center rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {hasActiveFilters
                ? `${filteredUsers.length} of ${users.length}`
                : `${users.length} ${users.length === 1 ? "user" : "users"}`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadUsers(true)}
            disabled={loading || refreshing}
            aria-label="Refresh users"
            title="Refresh users"
          >
            <RefreshCw
              size={13}
              className={cn(refreshing && "animate-spin")}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreateOpen(true)}
          >
            <UserPlus size={14} aria-hidden="true" />
            <span>Create User</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="custom-scrollbar flex-1 overflow-y-auto p-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-5">
          {/* Toolbar: Search + Filters */}
          <section
            aria-label="Filter users"
            className="flex flex-col gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
          >
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email…"
                aria-label="Search users by display name or email"
                className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/70 pl-9 pr-8 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Role & Status filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="filter-role"
                  className="text-xs font-medium text-zinc-500 dark:text-zinc-400"
                >
                  Role
                </label>
                <select
                  id="filter-role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                  className="h-9 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/70 px-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="ALL">All roles</option>
                  {ALL_USER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="filter-status"
                  className="text-xs font-medium text-zinc-500 dark:text-zinc-400"
                >
                  Status
                </label>
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as StatusFilter)
                  }
                  className="h-9 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/70 px-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="ALL">All statuses</option>
                  {ALL_USER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X size={13} aria-hidden="true" />
                  Clear
                </Button>
              )}
            </div>
          </section>

          {/* Table / Loading / Error / Empty states */}
          {loading ? (
            <UsersTableSkeleton />
          ) : error ? (
            <div className="mx-auto my-12 flex max-w-md flex-col items-center gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-8 text-center shadow-xs">
              <AlertTriangle
                size={28}
                className="text-rose-500"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Could not load users
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {error}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadUsers(false)}
              >
                <RefreshCw size={13} aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : users.length === 0 ? (
            <div className="mx-auto my-12 flex max-w-md flex-col items-center gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-8 text-center shadow-xs">
              <Users
                size={28}
                className="text-zinc-400 dark:text-zinc-500"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                No users found
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Create the first user account to grant access to CommitLens.
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setCreateOpen(true)}
              >
                <UserPlus size={14} aria-hidden="true" />
                Create User
              </Button>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="mx-auto my-12 flex max-w-md flex-col items-center gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-8 text-center shadow-xs">
              <Search
                size={26}
                className="text-zinc-400 dark:text-zinc-500"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                No matching users
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No users match your current search or filter criteria.
              </p>
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 shadow-xs">
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="admin-users-table-caption"
                className="admin-table-wrapper custom-scrollbar"
              >
                <table className="admin-users-table text-left text-sm">
                  <caption
                    id="admin-users-table-caption"
                    className="visually-hidden"
                  >
                    CommitLens user accounts and administrative actions
                  </caption>
                  <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/95 dark:bg-zinc-900/95 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    <tr>
                      <th scope="col" className="px-5 py-3">
                        Display Name
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Email
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Role
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Last Login
                      </th>
                      <th scope="col" className="px-5 py-3 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
                    {filteredUsers.map((row) => {
                      const isSelf = Boolean(
                        currentUser && row.id === currentUser.id
                      );
                      const isDisabled = row.status === "DISABLED";
                      const isLastActiveAdmin =
                        row.role === "ADMIN" &&
                        row.status === "ACTIVE" &&
                        activeAdminCount <= 1;

                      // Guardrails & tooltips
                      const resetPasswordDisabled =
                        isSelf || isDisabled || isLastActiveAdmin;
                      const resetPasswordTooltip = isSelf
                        ? "You cannot reset your own password here. Visit Profile & Settings to change it."
                        : isDisabled
                          ? "Activate this user before resetting their password."
                          : isLastActiveAdmin
                            ? "Cannot reset the password of the last active administrator (would revert status to PENDING)."
                            : "Reset password";

                      const changeStatusDisabled = isSelf || isLastActiveAdmin;
                      const changeStatusTooltip = isSelf
                        ? "You cannot change your own account status."
                        : isLastActiveAdmin
                          ? "Cannot disable the last active administrator."
                          : "Change status";

                      const changeRoleDisabled = isSelf || isLastActiveAdmin;
                      const changeRoleTooltip = isSelf
                        ? "You cannot change your own role."
                        : isLastActiveAdmin
                          ? "Cannot demote the last active administrator."
                          : "Change role";

                      const deleteDisabled = isSelf || isLastActiveAdmin;
                      const deleteTooltip = isSelf
                        ? "You cannot delete your own account."
                        : isLastActiveAdmin
                          ? "Cannot delete the last active administrator."
                          : "Delete user";

                      return (
                        <tr
                          key={row.id}
                          className={cn(
                            "transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40",
                            isSelf && "bg-indigo-500/[0.03] dark:bg-indigo-500/[0.05]"
                          )}
                        >
                          {/* Display Name (row header) */}
                          <th
                            scope="row"
                            className="bg-white dark:bg-zinc-900/80 px-5 py-3.5 font-medium text-zinc-900 dark:text-zinc-100"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/12 text-xs font-semibold text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500/25">
                                {getUserInitials(row.displayName, row.email)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                                    {row.displayName}
                                  </span>
                                  {isSelf && (
                                    <span className="inline-flex items-center rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500/25">
                                      You
                                    </span>
                                  )}
                                </div>
                                {isSelf && (
                                  <Link
                                    href="/settings"
                                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-normal text-indigo-600 dark:text-indigo-400 hover:underline"
                                  >
                                    <Settings size={10} aria-hidden="true" />
                                    Change your password in Profile &amp; Settings
                                  </Link>
                                )}
                              </div>
                            </div>
                          </th>

                          {/* Email */}
                          <td
                            data-label="Email"
                            className="px-4 py-3.5 text-zinc-600 dark:text-zinc-300"
                          >
                            <span className="block max-w-[240px] truncate" title={row.email}>
                              {row.email}
                            </span>
                          </td>

                          {/* Role */}
                          <td data-label="Role" className="px-4 py-3.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
                                ROLE_BADGE_STYLES[row.role]
                              )}
                            >
                              {row.role === "ADMIN" && (
                                <Shield size={11} aria-hidden="true" />
                              )}
                              {row.role}
                            </span>
                          </td>

                          {/* Status */}
                          <td data-label="Status" className="px-4 py-3.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
                                STATUS_BADGE_STYLES[row.status]
                              )}
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  STATUS_DOT_STYLES[row.status]
                                )}
                                aria-hidden="true"
                              />
                              {row.status}
                            </span>
                          </td>

                          {/* Last Login */}
                          <td
                            data-label="Last Login"
                            className="px-4 py-3.5 text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap"
                          >
                            {row.lastLoginAt ? (
                              <time
                                dateTime={row.lastLoginAt}
                                title={formatFullDate(row.lastLoginAt)}
                              >
                                {formatRelativeDate(row.lastLoginAt)}
                              </time>
                            ) : (
                              <span className="italic text-zinc-400 dark:text-zinc-500">
                                Never
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td
                            data-label="Actions"
                            className="px-5 py-3.5 text-right"
                          >
                            <div className="flex items-center justify-end gap-1">
                              <ActionIconButton
                                label={`Edit profile for ${row.displayName}`}
                                tooltip={
                                  isSelf
                                    ? "Edit your email or display name"
                                    : "Edit profile"
                                }
                                onClick={() => setEditingUser(row)}
                              >
                                <Pencil size={15} aria-hidden="true" />
                              </ActionIconButton>

                              <ActionIconButton
                                label={`Reset password for ${row.displayName}`}
                                tooltip={resetPasswordTooltip}
                                disabled={resetPasswordDisabled}
                                onClick={() => setResettingUser(row)}
                              >
                                <KeyRound size={15} aria-hidden="true" />
                              </ActionIconButton>

                              <ActionIconButton
                                label={`Change status for ${row.displayName}`}
                                tooltip={changeStatusTooltip}
                                disabled={changeStatusDisabled}
                                onClick={() => setStatusUser(row)}
                              >
                                <Power size={15} aria-hidden="true" />
                              </ActionIconButton>

                              <ActionIconButton
                                label={`Change role for ${row.displayName}`}
                                tooltip={changeRoleTooltip}
                                disabled={changeRoleDisabled}
                                onClick={() => setRoleUser(row)}
                              >
                                <Shield size={15} aria-hidden="true" />
                              </ActionIconButton>

                              <ActionIconButton
                                label={`Delete ${row.displayName}`}
                                tooltip={deleteTooltip}
                                disabled={deleteDisabled}
                                danger
                                onClick={() => setDeletingUser(row)}
                              >
                                <Trash2 size={15} aria-hidden="true" />
                              </ActionIconButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modals (conditionally mounted so form state initializes cleanly on each open) */}
      {createOpen && (
        <CreateUserModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreated={handleUserCreated}
        />
      )}

      {editingUser && (
        <EditUserProfileModal
          key={editingUser.id}
          user={editingUser}
          isSelf={Boolean(currentUser && editingUser.id === currentUser.id)}
          onClose={() => setEditingUser(null)}
          onUpdated={handleUserUpdated}
        />
      )}

      {resettingUser && (
        <ResetPasswordModal
          key={resettingUser.id}
          user={resettingUser}
          onClose={() => setResettingUser(null)}
          onSuccess={handlePasswordReset}
        />
      )}

      {statusUser && (
        <ChangeStatusModal
          key={statusUser.id}
          user={statusUser}
          onClose={() => setStatusUser(null)}
          onSuccess={handleStatusChanged}
        />
      )}

      {roleUser && (
        <ChangeRoleModal
          key={roleUser.id}
          user={roleUser}
          onClose={() => setRoleUser(null)}
          onSuccess={handleRoleChanged}
        />
      )}

      {deletingUser && (
        <DeleteUserModal
          key={deletingUser.id}
          user={deletingUser}
          onClose={() => setDeletingUser(null)}
          onDeleted={handleUserDeleted}
        />
      )}
    </div>
  );
}
