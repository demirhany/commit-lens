import type {
  ApiResponse,
  GitProvider,
  UnifiedRepo,
  UnifiedCommitSearchResponse,
  UnifiedCommitDetail,
  JiraIssueCommitResponseDto,
} from "./types";
import { DEFAULT_PROFILE } from "./types";

const BASE_URL = "";

const CSRF_COOKIE_NAME = "XSRF-TOKEN";
const CSRF_HEADER_NAME = "X-XSRF-TOKEN";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export type UnauthorizedHandler = (message?: string | null) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers a global handler invoked when any authenticated API call returns 401
 * (e.g. admin-revoked Redis session or expired session).
 * Returns an unregister function for cleanup.
 */
export function registerUnauthorizedHandler(
  handler: UnauthorizedHandler
): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

let inFlightCsrfRefresh: Promise<void> | null = null;

/** Reads a non-HttpOnly cookie value by name from document.cookie. */
export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const raw = trimmed.slice(prefix.length);
      if (!raw) return null;
      try {
        return decodeURIComponent(raw) || null;
      } catch {
        return raw || null;
      }
    }
  }
  return null;
}

/**
 * Reads the current XSRF-TOKEN cookie directly from document.cookie (never cached).
 * If absent (e.g. after logout or password change), calls GET /api/auth/csrf with
 * credentials: "include" to initialize a fresh cookie, then re-reads document.cookie.
 */
async function ensureCsrfToken(): Promise<string | null> {
  const existing = getCookie(CSRF_COOKIE_NAME);
  if (existing) return existing;
  if (typeof document === "undefined") return null;

  if (!inFlightCsrfRefresh) {
    inFlightCsrfRefresh = (async () => {
      try {
        await fetch(`${BASE_URL}/api/auth/csrf`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
      } catch {
        // Ignore network errors here; the actual request will surface the error
      } finally {
        inFlightCsrfRefresh = null;
      }
    })();
  }

  await inFlightCsrfRefresh;
  return getCookie(CSRF_COOKIE_NAME);
}

export interface ApiFetchOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** Set true for endpoints where 401 is handled locally (e.g. /login, /me) */
  skipUnauthorizedHandler?: boolean;
}

// ─── Generic fetch wrapper ────────────────────────────────────────────────────
export async function apiFetch<T>(
  path: string,
  init: ApiFetchOptions = {}
): Promise<ApiResponse<T>> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers ?? {}),
  };

  if (MUTATING_METHODS.has(method)) {
    const csrfToken = await ensureCsrfToken();
    if (csrfToken) {
      headers[CSRF_HEADER_NAME] = csrfToken;
    }
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    headers,
    credentials: "include",
    // Next.js App Router: opt-out of static caching for dynamic data
    cache: "no-store",
  });

  // 204 No Content (e.g. DELETE) has no body
  if (res.status === 204) {
    return { success: true, status: 204 };
  }

  // Try to parse JSON regardless of status so we can extract the message
  let body: ApiResponse<T>;
  try {
    body = await res.json();
  } catch {
    body = {
      success: false,
      status: res.status,
      message: `Unexpected response from server (${res.status})`,
    };
  }

  // If the HTTP request failed but the server returned a non-envelope body,
  // normalise it into our ApiResponse shape.
  if (!res.ok && body.success === undefined) {
    body = {
      success: false,
      status: res.status,
      message: body.message ?? `Request failed with status ${res.status}`,
    };
  }

  // Global 401 session revocation interceptor (excluding /login and /me)
  const isExcludedPath =
    path === "/api/auth/login" ||
    path.startsWith("/api/auth/login?") ||
    path === "/api/user/me" ||
    path.startsWith("/api/user/me?");

  if (
    res.status === 401 &&
    !init.skipUnauthorizedHandler &&
    !isExcludedPath &&
    unauthorizedHandler
  ) {
    unauthorizedHandler(body.message);
  }

  return body;
}

/**
 * Returns a `&profileName=...` suffix, or an empty string when the profile is
 * unset or "DEFAULT" — the backend then applies its default rules.
 */
export function profileQuery(profileName?: string | null): string {
  if (!profileName || profileName === DEFAULT_PROFILE) return "";
  return `&profileName=${encodeURIComponent(profileName)}`;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

/** GET /api/git-analysis/repos?provider={provider} */
export function fetchRepos(
  provider: GitProvider = "GITHUB"
): Promise<ApiResponse<UnifiedRepo[]>> {
  return apiFetch<UnifiedRepo[]>(
    `/api/git-analysis/repos?provider=${provider}`
  );
}

/** GET /api/git-analysis/repos/{owner}/{repo}?provider={provider} */
export function fetchRepo(
  owner: string,
  repo: string,
  provider: GitProvider = "GITHUB"
): Promise<ApiResponse<UnifiedRepo>> {
  return apiFetch<UnifiedRepo>(
    `/api/git-analysis/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}?provider=${provider}`
  );
}

/** GET /api/git-analysis/repos/{owner}/{repo}/commits?query={q}&page={page}&perPage={perPage}&provider={provider} */
export function fetchCommits(
  owner: string,
  repo: string,
  query: string,
  page = 1,
  perPage = 100,
  provider: GitProvider = "GITHUB",
  profileName?: string
): Promise<ApiResponse<UnifiedCommitSearchResponse>> {
  const params = new URLSearchParams({
    query,
    page: String(page),
    perPage: String(perPage),
    provider,
  });
  return apiFetch<UnifiedCommitSearchResponse>(
    `/api/git-analysis/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?${params}${profileQuery(profileName)}`
  );
}

/** GET /api/git-analysis/repos/{owner}/{repo}/commits/{sha} */
export function fetchCommitDetail(
  owner: string,
  repo: string,
  sha: string,
  provider: GitProvider = "GITHUB",
  profileName?: string
): Promise<ApiResponse<UnifiedCommitDetail>> {
  return apiFetch<UnifiedCommitDetail>(
    `/api/git-analysis/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits/${sha}?provider=${provider}${profileQuery(profileName)}`
  );
}

/** GET /api/jira/issues/{issueKey}/commits */
export async function fetchJiraIssueCommits(
  issueKey: string,
  profileName?: string
): Promise<JiraIssueCommitResponseDto> {
  const res = await apiFetch<JiraIssueCommitResponseDto>(
    `/api/jira/issues/${encodeURIComponent(issueKey.trim().toUpperCase())}/commits${profileName && profileName !== DEFAULT_PROFILE ? `?profileName=${encodeURIComponent(profileName)}` : ""}`
  );

  if (!res.success || !res.data) {
    if (res.status === 404) {
      throw new Error(`"${issueKey.toUpperCase()}" Jira bileti bulunamadı.`);
    }
    throw new Error(
      res.details?.length
        ? `${res.message ?? "Hata"}: ${res.details.join(", ")}`
        : res.message ?? "Jira commit'leri yüklenirken bir sunucu hatası oluştu."
    );
  }

  return res.data;
}
