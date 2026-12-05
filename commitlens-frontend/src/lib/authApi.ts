import { apiFetch } from "./api";
import type {
  ApiResponse,
  ChangePasswordRequest,
  LoginRequest,
  PasswordActivationRequest,
  UserDto,
} from "./types";

/**
 * GET /api/user/me
 * Hydrates the currently authenticated user.
 */
export function fetchCurrentUser(): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>("/api/user/me", {
    method: "GET",
    skipUnauthorizedHandler: true,
  });
}

/**
 * POST /api/auth/login
 * Authenticates a user with email & password.
 * - If status === "ACTIVE": backend creates a Redis session cookie.
 * - If status === "PENDING": backend intentionally does NOT create a session yet.
 */
export function loginUser(
  payload: LoginRequest
): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>("/api/auth/login", {
    method: "POST",
    body: payload,
    skipUnauthorizedHandler: true,
  });
}

/**
 * POST /api/auth/activate-password
 * Activates a PENDING user by replacing their temporary password with a permanent one.
 * On success, backend establishes a Redis session and returns the ACTIVE UserDto.
 */
export function activatePasswordUser(
  payload: PasswordActivationRequest
): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>("/api/auth/activate-password", {
    method: "POST",
    body: payload,
    skipUnauthorizedHandler: true,
  });
}

/**
 * POST /api/auth/change-password
 * Changes the authenticated user's password and invalidates all active Redis sessions.
 * Uses skipUnauthorizedHandler so a 401 "Current password is incorrect" does not
 * erroneously log the user out; AuthContext handles genuine session expiry separately.
 */
export function changePasswordUser(
  payload: ChangePasswordRequest
): Promise<ApiResponse<void>> {
  return apiFetch<void>("/api/auth/change-password", {
    method: "POST",
    body: payload,
    skipUnauthorizedHandler: true,
  });
}

/**
 * POST /api/auth/logout
 * Invalidates the current Redis session on the backend.
 */
export function logoutUser(): Promise<ApiResponse<void>> {
  return apiFetch<void>("/api/auth/logout", {
    method: "POST",
    skipUnauthorizedHandler: true,
  });
}

export const authApi = {
  fetchCurrentUser,
  loginUser,
  activatePasswordUser,
  changePasswordUser,
  logoutUser,
};
