import type { Metadata } from "next";
import { ProfileSettingsView } from "@/components/settings/ProfileSettingsView";

export const metadata: Metadata = {
  title: "Profile & Settings",
  description: "View your profile details and update your CommitLens password.",
};

export default function SettingsPage() {
  return <ProfileSettingsView />;
}
