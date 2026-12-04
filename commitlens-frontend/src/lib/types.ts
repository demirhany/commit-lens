// ─── API Envelope ────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  status: number;
  message?: string | null;
  data?: T | null;
  details?: string[] | null;
  timestamp?: string | null;
}

// ─── Auth & User ──────────────────────────────────────────────────────────────
export type UserRole = "ADMIN" | "MEMBER" | "VIEWER";

export type UserStatus = "ACTIVE" | "PENDING" | "DISABLED";

export interface UserDto {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  lastLoginAt?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface PasswordActivationRequest {
  email: string;
  temporaryPassword: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UserCreateRequest {
  email: string;
  displayName: string;
  password: string;
  role: UserRole;
  status: Extract<UserStatus, "PENDING" | "ACTIVE">;
}

export interface UserUpdateRequest {
  email?: string | null;
  displayName?: string | null;
}

export interface UserPasswordResetRequest {
  newPassword: string;
}

export interface UserStatusChangeRequest {
  newStatus: Extract<UserStatus, "ACTIVE" | "DISABLED">;
}

export interface UserRoleChangeRequest {
  newRole: UserRole;
}


// ─── Repository ───────────────────────────────────────────────────────────────
export interface UnifiedRepo {
  id: string;
  name: string;
  fullName: string;
  owner: string;
  defaultBranch: string;
  isPrivate: boolean;
  htmlUrl: string;
}

// ─── Commit (list item) ───────────────────────────────────────────────────────
export interface UnifiedRawCommit {
  sha: string;
  message?: string | null;
  authorName: string;
  authorEmail?: string | null;
  date?: string | null; // Instant serialised as ISO string
  htmlUrl?: string | null;
}

export interface UnifiedParsedCommit {
  rawCommitDto: UnifiedRawCommit;
  parsedMessage?: ParsedCommitMessage | null;
}

// ─── Commit search response ───────────────────────────────────────────────────
export interface UnifiedCommitSearchResponse {
  totalCount?: number | null;
  page: number;
  perPage: number;
  items: UnifiedParsedCommit[];
}

// ─── Parsed conventional commit message ──────────────────────────────────────
export interface ParsedCommitMessage {
  rawMessage: string;
  type?: string | null;
  scope?: string | null;
  description: string;
  isBreakingChange?: boolean | null;
  isConventional?: boolean | null;
  jiraKeys?: string[] | null;
}

// ─── File diff ────────────────────────────────────────────────────────────────
export interface UnifiedFileDiff {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
}

// ─── Commit detail ────────────────────────────────────────────────────────────
export interface UnifiedCommitDetail {
  parsedCommitDto: UnifiedParsedCommit;
  totalAdditions: number;
  totalDeletions: number;
  files: UnifiedFileDiff[];
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export type GitProvider = "GITHUB" | "BITBUCKET";

// ─── Jira Integration ─────────────────────────────────────────────────────────
export interface JiraCommitDto {
  provider: GitProvider;
  owner: string;
  repo: string;
  repoName?: string;
  commit: UnifiedParsedCommit;
}

export interface JiraIssueCommitResponseDto {
  issueKey: string;
  summary: string;
  totalCommits: number;
  commits: JiraCommitDto[];
}

/** Lightweight context stored per-SHA to open CommitDetailModal correctly */
export interface JiraCommitContext {
  owner: string;
  repo: string;
  repoName?: string;
  provider: GitProvider;
}

// ─── Specifications ───────────────────────────────────────────────────────────
export type ScopePolicy = "OPTIONAL" | "REQUIRED" | "DISABLED";

/** Sentinel value used by the UI for the built-in Conventional Commits profile */
export const DEFAULT_PROFILE = "DEFAULT";

export interface SpecificationTypeResponse {
  id: number;
  name: string;
  description?: string | null;
}

export interface SpecificationScopeResponse {
  id: number;
  name: string;
  description?: string | null;
}

export interface SpecificationResponse {
  id: number;
  profileName: string;
  description?: string | null;
  types: SpecificationTypeResponse[];
  scopes: SpecificationScopeResponse[];
  scopePolicy: ScopePolicy;
}

export interface SpecificationItemRequest {
  name: string;
  description?: string | null;
}

export interface SpecificationCreateRequest {
  profileName: string;
  description?: string | null;
  types: SpecificationItemRequest[];
  scopes?: SpecificationItemRequest[] | null;
  scopePolicy: ScopePolicy;
}

export type SpecificationUpdateRequest = SpecificationCreateRequest;
