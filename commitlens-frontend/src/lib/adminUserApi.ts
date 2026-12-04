import { apiFetch } from "./api";
import type {
  ApiResponse,
  UserCreateRequest,
  UserDto,
  UserPasswordResetRequest,
  UserRoleChangeRequest,
  UserStatusChangeRequest,
  UserUpdateRequest,
} from "./types";

const ADMIN_USERS_BASE = "/api/admin/users";

/** GET /api/admin/users — returns all non-deleted users */
export function fetchAdminUsers(): Promise<ApiResponse<UserDto[]>> {
  return apiFetch<UserDto[]>(ADMIN_USERS_BASE, {
    method: "GET",
  });
}

/** POST /api/admin/users — creates a new user */
export function createAdminUser(
  payload: UserCreateRequest
): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>(ADMIN_USERS_BASE, {
    method: "POST",
    body: payload,
  });
}

/** PATCH /api/admin/users/{id} — updates a user's email and/or display name */
export function updateAdminUser(
  id: string,
  payload: UserUpdateRequest
): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>(`${ADMIN_USERS_BASE}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
  });
}

/**
 * POST /api/admin/users/{id}/reset-password
 * Resets a user's password, reverts status to PENDING, and revokes all active sessions.
 */
export function resetAdminUserPassword(
  id: string,
  payload: UserPasswordResetRequest
): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>(
    `${ADMIN_USERS_BASE}/${encodeURIComponent(id)}/reset-password`,
    {
      method: "POST",
      body: payload,
    }
  );
}

/**
 * PATCH /api/admin/users/{id}/status
 * Changes a user's status (ACTIVE <-> DISABLED). Disabling revokes all active sessions.
 */
export function changeAdminUserStatus(
  id: string,
  payload: UserStatusChangeRequest
): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>(
    `${ADMIN_USERS_BASE}/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: payload,
    }
  );
}

/**
 * PATCH /api/admin/users/{id}/role
 * Changes a user's role and immediately revokes all active sessions.
 */
export function changeAdminUserRole(
  id: string,
  payload: UserRoleChangeRequest
): Promise<ApiResponse<UserDto>> {
  return apiFetch<UserDto>(
    `${ADMIN_USERS_BASE}/${encodeURIComponent(id)}/role`,
    {
      method: "PATCH",
      body: payload,
    }
  );
}

/**
 * DELETE /api/admin/users/{id}
 * Soft-deletes a user and immediately terminates all active sessions.
 */
export function deleteAdminUser(id: string): Promise<ApiResponse<void>> {
  return apiFetch<void>(`${ADMIN_USERS_BASE}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export const adminUserApi = {
  fetchAdminUsers,
  createAdminUser,
  updateAdminUser,
  resetAdminUserPassword,
  changeAdminUserStatus,
  changeAdminUserRole,
  deleteAdminUser,
};
