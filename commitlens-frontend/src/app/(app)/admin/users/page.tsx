import type { Metadata } from "next";
import { AdminUsersView } from "@/components/admin/AdminUsersView";

export const metadata: Metadata = {
  title: "User Management | Admin",
  description: "Manage CommitLens user accounts, roles, statuses, and sessions.",
};

export default function AdminUsersPage() {
  return <AdminUsersView />;
}
