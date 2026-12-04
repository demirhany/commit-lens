"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GitCommitHorizontal,
  GitBranch,
  Ticket,
  ListChecks,
  Shield,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Git Analysis", href: "/workspace", icon: GitBranch },
  { label: "Jira Tracing", href: "/jira", icon: Ticket },
  { label: "Specifications", href: "/specifications", icon: ListChecks },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Admin", href: "/admin/users", icon: Shield, adminOnly: true },
];

function getInitials(displayName?: string | null, email?: string | null): string {
  const source = (displayName?.trim() || email?.trim() || "U");
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const pathname = usePathname();
  const { user, isAdmin, logout } = useAuth();

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || isAdmin
  );

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md transition-[width] duration-200",
        collapsed ? "w-16" : "w-56"
      )}
    >
      {/* Brand + toggle */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-zinc-200 dark:border-zinc-800 px-3",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        {!collapsed && (
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 ring-1 ring-indigo-500/30">
              <GitCommitHorizontal size={15} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <span className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              CommitLens
            </span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* Links */}
      <nav className="flex flex-1 flex-col gap-1 p-2">
        {visibleNavItems.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/30"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
              )}
            >
              <Icon size={16} className="shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User & Logout footer */}
      {user && (
        <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-2">
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg p-1",
              collapsed ? "flex-col justify-center gap-2" : "justify-between"
            )}
          >
            <Link
              href="/settings"
              className={cn(
                "flex items-center gap-2.5 min-w-0 flex-1 rounded-lg p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors",
                collapsed && "justify-center flex-initial"
              )}
              title={`Profile & Settings — ${user.displayName} (${user.email})`}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-xs font-semibold text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/30">
                {getInitials(user.displayName, user.email)}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {user.displayName}
                  </p>
                  <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                    {user.email}
                  </p>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Sign out"
              title="Sign out"
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-40"
              )}
            >
              {loggingOut ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <LogOut size={15} />
              )}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
