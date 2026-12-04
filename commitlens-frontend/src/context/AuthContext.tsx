"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { registerUnauthorizedHandler } from "@/lib/api";
import {
  activatePasswordUser,
  changePasswordUser,
  fetchCurrentUser,
  loginUser,
  logoutUser,
} from "@/lib/authApi";
import type {
  ChangePasswordRequest,
  LoginRequest,
  PasswordActivationRequest,
  UserDto,
} from "@/lib/types";
import { formatApiError } from "@/lib/utils";
import { toast } from "@/components/ui/Toast";

export interface LoginOutcome {
  ok: boolean;
  user?: UserDto;
  error?: string;
}

export interface ChangePasswordOutcome {
  ok: boolean;
  error?: string;
  sessionInvalidated?: boolean;
}

export interface AuthContextType {
  user: UserDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (credentials: LoginRequest) => Promise<LoginOutcome>;
  activatePassword: (
    payload: PasswordActivationRequest
  ) => Promise<LoginOutcome>;
  changePassword: (
    payload: ChangePasswordRequest
  ) => Promise<ChangePasswordOutcome>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserDto | null>;
  clearAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Guards against duplicate session-revocation toasts/redirects from concurrent 401s
  const revocationHandledRef = useRef(false);
  const userRef = useRef<UserDto | null>(null);
  const pathnameRef = useRef<string>(pathname);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const clearAuth = useCallback(() => {
    setUser(null);
    userRef.current = null;
  }, []);

  /**
   * Hydrates user state via GET /api/user/me.
   */
  const hydrateUser = useCallback(async (): Promise<UserDto | null> => {
    try {
      const res = await fetchCurrentUser();
      if (res.success && res.data && res.data.status === "ACTIVE") {
        setUser(res.data);
        userRef.current = res.data;
        revocationHandledRef.current = false;
        return res.data;
      }

      // 401, 403, 404, or non-ACTIVE status -> treat as unauthenticated
      setUser(null);
      userRef.current = null;
      return null;
    } catch {
      setUser(null);
      userRef.current = null;
      return null;
    }
  }, []);

  // Initial mount hydration
  useEffect(() => {
    let active = true;
    (async () => {
      await hydrateUser();
      if (active) {
        setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrateUser]);

  // Global 401 session revocation handler for all subsequent API calls
  useEffect(() => {
    return registerUnauthorizedHandler((backendMessage) => {
      const hadUser = userRef.current !== null;
      clearAuth();

      const currentPath = pathnameRef.current;
      const isPublicAuthPage =
        currentPath === "/login" || currentPath === "/activate-password";

      if (!revocationHandledRef.current) {
        revocationHandledRef.current = true;
        if (hadUser || !isPublicAuthPage) {
          toast(
            backendMessage && backendMessage !== "Authentication required"
              ? backendMessage
              : "Your session has expired or was revoked. Please sign in again.",
            "error"
          );
        }
        if (!isPublicAuthPage) {
          router.replace("/login");
        }
        // Reset guard shortly after redirect completes so future sessions can trigger it
        setTimeout(() => {
          revocationHandledRef.current = false;
        }, 1500);
      }
    });
  }, [clearAuth, router]);

  const refreshUser = useCallback(async (): Promise<UserDto | null> => {
    const nextUser = await hydrateUser();
    if (!nextUser) {
      const currentPath = pathnameRef.current;
      const isPublic =
        currentPath === "/" ||
        currentPath === "/login" ||
        currentPath === "/activate-password";
      if (!isPublic) {
        router.replace("/login");
      }
    }
    return nextUser;
  }, [hydrateUser, router]);

  const login = useCallback(async (credentials: LoginRequest): Promise<LoginOutcome> => {
    try {
      const res = await loginUser(credentials);
      if (!res.success || !res.data) {
        return {
          ok: false,
          error: formatApiError(res, "Invalid email or password."),
        };
      }

      if (res.data.status === "ACTIVE") {
        setUser(res.data);
        userRef.current = res.data;
        revocationHandledRef.current = false;
        return { ok: true, user: res.data };
      }

      if (res.data.status === "PENDING") {
        // Backend intentionally does not create a session yet for PENDING users
        setUser(null);
        userRef.current = null;
        return { ok: true, user: res.data };
      }

      setUser(null);
      userRef.current = null;
      return {
        ok: false,
        error: "Your account is currently disabled. Please contact an administrator.",
      };
    } catch {
      return {
        ok: false,
        error: "Network error — could not reach the server.",
      };
    }
  }, []);

  const activatePassword = useCallback(
    async (payload: PasswordActivationRequest): Promise<LoginOutcome> => {
      try {
        const res = await activatePasswordUser(payload);
        if (!res.success || !res.data) {
          return {
            ok: false,
            error: formatApiError(res, "Could not activate your password."),
          };
        }

        if (res.data.status === "ACTIVE") {
          setUser(res.data);
          userRef.current = res.data;
          revocationHandledRef.current = false;
          return { ok: true, user: res.data };
        }

        return {
          ok: false,
          error: "Account could not be activated. Please contact an administrator.",
        };
      } catch {
        return {
          ok: false,
          error: "Network error — could not reach the server.",
        };
      }
    },
    []
  );

  const changePassword = useCallback(
    async (payload: ChangePasswordRequest): Promise<ChangePasswordOutcome> => {
      try {
        const res = await changePasswordUser(payload);
        if (res.success) {
          // Backend invalidates all Redis sessions for this user on password change
          clearAuth();
          toast("Password updated. Please log in again.", "success");
          router.replace("/login");
          return { ok: true, sessionInvalidated: true };
        }

        // Distinguish wrong current password (401) from genuine session revocation / disabled user (401)
        if (
          res.status === 401 &&
          res.message !== "Current password is incorrect"
        ) {
          const message = formatApiError(
            res,
            "Your session has expired. Please sign in again."
          );
          clearAuth();
          toast(message, "error");
          router.replace("/login");
          return { ok: false, error: message, sessionInvalidated: true };
        }

        return {
          ok: false,
          error: formatApiError(res, "Could not update your password."),
        };
      } catch {
        return {
          ok: false,
          error: "Network error — could not reach the server.",
        };
      }
    },
    [clearAuth, router]
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutUser();
    } catch {
      // Proceed with client-side cleanup even if network/session already failed
    } finally {
      clearAuth();
      toast("Signed out successfully.", "info");
      router.replace("/login");
    }
  }, [clearAuth, router]);

  const isAuthenticated = Boolean(user && user.status === "ACTIVE");
  const isAdmin = isAuthenticated && user?.role === "ADMIN";

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        isAdmin,
        login,
        activatePassword,
        changePassword,
        logout,
        refreshUser,
        clearAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
