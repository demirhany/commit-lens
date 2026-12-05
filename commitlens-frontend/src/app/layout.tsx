import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { SpecificationProvider } from "@/context/SpecificationContext";
import { ToastContainer } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: {
    default: "CommitLens",
    template: "%s · CommitLens",
  },
  description:
    "Gain deep visibility into your Git history and conventional commits.",
  keywords: ["git", "commits", "conventional commits", "jira", "github", "developer tools"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="h-full antialiased dark"
      suppressHydrationWarning
    >
      <body className="h-full bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
        <ThemeProvider>
          <AuthProvider>
            <SpecificationProvider>{children}</SpecificationProvider>
            <ToastContainer />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
