# CommitLens

CommitLens is a lightweight, self-hosted analytics engine that turns raw Git commit history from GitHub and Bitbucket into actionable insights. It parses every commit against the [Conventional Commits](https://www.conventionalcommits.org/) specification or custom team-defined specifications, traces Jira issues back to the code that implemented them, and secures team workspaces with session-based authentication and role-based access control.

## Screenshots

![Git Analysis with custom specification profile](docs/commitlens-main_with_specification.png)

<details>
<summary>More screenshots (Commit Detail, Analytics, Specifications, Admin)</summary>

### Commit Detail Modal
![Commit detail view showing body, diff stats, and changed files](docs/commitlens-commit_detail.png)

### Analytics Charts
![Analytics charts showing commit type distribution, timeline, and top contributors](docs/commitlens-analytics.png)

### Custom Specification Management
![New specification modal](docs/commitlens-specification.png)

### Admin User Management
![Admin user management page](docs/commitlens-admin_page.png)

</details>

---

## Architecture & Tech Stack

### System & Network Architecture

```mermaid
flowchart TB
    Browser(["Developer / Browser"]) -->|HTTPS| Proxy["TLS Reverse Proxy"]

    subgraph DockerNet["Docker Compose Internal Network (commitlens-prod)"]
        Frontend["frontend · Next.js 16\nHost :3000 (FRONTEND_PORT)\n/api/* rewrite → api:8100"]
        API["api · Spring Boot 4.1 + Kotlin 2.3\nInternal :8100\nSpring Security · Spring Modulith"]
        Redis[("redis:8.10.1-alpine (:6379)\nIndexed Sessions · REST Cache")]
        Postgres[("postgres:16-alpine (:5432)\nFlyway · ddl-auto=validate")]

        Frontend -->|"Internal HTTP (/api/*)"| API
        API <-->|"Sessions & @Cacheable"| Redis
        API <-->|"Users & Specifications"| Postgres
    end

    subgraph External["External APIs"]
        GitHub["GitHub API"]
        Bitbucket["Bitbucket API"]
        Jira["Atlassian Jira"]
    end

    Proxy -->|"HTTP :3000"| Frontend
    API -->|"Search, Repos & Diffs"| GitHub
    API -->|"Repos & Diffstats"| Bitbucket
    API -->|"Issues & Dev-Status"| Jira
```

<details>
<summary><strong>View Internal Spring Modulith Boundaries</strong></summary>

```mermaid
flowchart TB
    subgraph CommitlensApiApplication["CommitlensApiApplication"]
        Auth["Auth\n[Module]"]
        User["User\n[Module]"]
        Jira["Jira\n[Module]"]
        Provider["Provider\n[Module]"]
        Specification["Specification\n[Module]"]
        Parser["Parser\n[Module]"]
        Core["Core\n[Module]"]
    end

    Specification -->|"depends on"| Parser
    Specification -->|"depends on"| Core
    User -->|"depends on"| Core
    Auth -.->|"listens to"| User
    Auth -->|"depends on"| Core
    Auth -->|"uses"| User
    Provider -->|"depends on"| Core
    Provider -->|"uses"| Parser
    Provider -->|"uses"| Specification
    Jira -->|"depends on"| Core
    Jira -->|"depends on"| Provider
    Jira -->|"uses"| Parser
    Jira -->|"uses"| Specification
```

</details>

<details>
<summary>Runtime Request &amp; Security Flow (Authentication &amp; Cached Analysis)</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as frontend (Next.js)
    participant S as Spring Security
    participant A as api Modules (Spring Boot)
    participant R as Redis
    participant P as PostgreSQL
    participant E as GitHub / Bitbucket API

    Note over B,E: 1. Authentication, CSRF Validation & Redis Session Creation
    B->>F: GET /api/auth/csrf (when XSRF-TOKEN cookie is absent)
    F->>S: Rewrite to http://api:8100/api/auth/csrf
    S-->>B: 200 OK + Set-Cookie XSRF-TOKEN

    B->>F: POST /api/auth/login (X-XSRF-TOKEN header + email/password)
    F->>S: Proxy to http://api:8100/api/auth/login
    S->>A: CSRF & CORS validated, invoke AuthController.login()
    A->>P: Verify credentials via UserApi (BCrypt / Argon2)
    P-->>A: Verified user
    A->>R: Persist indexed session (commitlens:session)
    A->>P: Update lastLoginAt
    A-->>F: 200 OK + Set-Cookie COMMITLENS_SESSION (HttpOnly, Secure, Lax)
    F-->>B: 200 OK (UserDto + session cookie)

    Note over B,E: 2. Authenticated Commit Analysis (Proxy, Security & Client-Level Cache)
    B->>F: GET /api/git-analysis/repos/{owner}/{repo}/commits?query=...&profileName=...
    F->>S: Rewrite to http://api:8100/api/git-analysis/... (with COMMITLENS_SESSION)
    S->>R: Resolve COMMITLENS_SESSION
    R-->>S: Valid SecurityContext
    S->>A: Authenticated, invoke GitAnalysisController.searchCommits()

    opt Custom specification profile selected
        A->>P: Load specification profile (specification module)
        P-->>A: Allowed types, scopes & ScopePolicy
    end

    A->>R: Lookup @Cacheable raw commits (CustomKeyGenerator MD5 key)
    alt Cache Hit
        R-->>A: Cached raw commits
    else Cache Miss
        A->>E: Fetch commits from GitHub / Bitbucket API
        E-->>A: Raw commit payload
        A->>R: Store raw response in Redis cache
    end

    A->>A: Parse commits against active specification (parser module)
    A-->>F: 200 OK (UnifiedCommitSearchResponseDto)
    F-->>B: 200 OK (Parsed commits & compliance data)
```

</details>

### Tech Stack & Project Layout

| Layer            | Technology                                                                                               |
|------------------|----------------------------------------------------------------------------------------------------------|
| Frontend         | Next.js 16 (App Router, Standalone Build), React 19 (React Compiler), TypeScript 5, Tailwind CSS v4, Lucide Icons, Recharts |
| Backend          | Kotlin 2.3, Spring Boot 4.1, Spring Modulith, Spring Security, Spring Data JPA / Hibernate, Log4j2       |
| Database         | PostgreSQL 16 (Users, specifications & Flyway SQL migrations), H2 (In-memory test database)              |
| Cache & Sessions | Redis 8+ (Client-level caching with `CustomKeyGenerator` + Spring Session indexed HTTP session store)    |

```
commit-lens/
├── commitlens-api/        # Spring Boot + Kotlin REST API (internal port 8100)
├── commitlens-frontend/   # Next.js dashboard with collapsible sidebar (port 3000)
├── docs/                  # Documentation assets & README screenshots
├── local/                 # Local IDE/CLI backend override template
│   └── commitlens-api.properties.template
├── docker/                # Modular development Docker Compose setup
│   ├── compose.yaml       # Root dev compose referencing sub-stacks
│   ├── .env.template      # Development environment template
│   ├── infra/             # Redis & PostgreSQL compose definition
│   ├── api/               # Backend container definition
│   └── frontend/          # Frontend container definition
└── prod/                  # Pre-built GHCR image production deployment
    ├── docker-compose.prod.yml       # Plug-and-play prod compose (recommended defaults)
    ├── docker-compose.prod.full.yml  # Full configuration compose (all backend env vars documented)
    ├── .env.template                 # Production environment template
    └── README.md                     # Production deployment & upgrade guide
```

The backend uses a modular monolith architecture with Spring Modulith boundaries (`auth`, `user`, `specification`, `provider`, `jira`, `parser`, `core` as an `OPEN` module), asynchronous post-commit session revocation (`UserSessionInvalidatedEvent`), and provider strategy patterns (`GitProvider`, `SearchableGitProvider`, `RepositoryAwareGitProvider`), enabling clean extension to new Git hosting platforms and issue trackers.

## Key Features

- **Authentication, RBAC & Session Management** — Cookie-based stateful sessions backed by indexed Redis (`Spring Session`), SPA-friendly CSRF protection (`X-XSRF-TOKEN`), configurable password hashing (`BCrypt` or `Argon2`), role-based access control (`ADMIN`, `MEMBER`, `VIEWER`), admin user management with instant session revocation, password activation/reset flows, and initial admin bootstrapping.
- **Conventional Commit Rule Specifications** — Create and manage custom commit profiles with user-defined allowed types, allowed scopes, and strict scope policies (`REQUIRED`, `OPTIONAL`, `DISABLED`).
- **Profile-Aware Commit Analysis** — Dynamically switch between the standard Conventional Commits baseline and custom specification profiles across Git Analysis and Jira Tracing, with selections persisted locally across navigation and reloads.
- **Conventional Commits Parsing** — Extracts `type`, `scope`, the `!` breaking-change marker, `BREAKING CHANGE:` footers, and referenced Jira keys with case-insensitive validation and scope sanitization.
- **Jira Issue-to-Commit Tracing** — Resolves all commits linked to an issue via the Atlassian Dev-Status integration across connected GitHub and Bitbucket repositories, parsed against the active specification profile.
- **Visual Analytics & Enhanced Table UX** — Commit type distribution, non-compliant commit highlighting with left-border accents, contributor trends, and per-commit diff statistics.
- **Modern Collapsible UI & Theme Toggle** — Collapsible sidebar navigation for streamlined workspace transitions and a unified dark/light theme toggle.
- **Client-Level Caching** — Intelligent caching at the REST client layer (GitHub, Bitbucket, Jira) with `CustomKeyGenerator` MD5 hashing, preventing redundant upstream calls when switching analysis profiles.
- **Production-Ready Storage & Migrations** — Versioned Flyway SQL migrations paired with Hibernate `ddl-auto=validate`, network-isolated production containers, and secure-by-default session cookies.

### Roles (RBAC)

| Role     | Access Level |
|----------|--------------|
| `ADMIN`  | Full administrative access, including `/api/admin/**` user management (create/edit/disable users, change roles, reset passwords, revoke active sessions) as well as all workspace and specification features. |
| `MEMBER` | Standard workspace access to analyze commits, trace Jira issues, and manage custom specifications. |
| `VIEWER` | Read-only workspace role for viewing commit analysis and Jira tracing results. |

## Quick Start (Docker Compose)

**Prerequisites:** Docker and Docker Compose v2.

### Development Setup (Local Source Build)

1. Clone the repository:
   ```bash
   git clone https://github.com/demirhany/commit-lens.git
   cd commit-lens
   ```

2. Configure environment variables:
   ```bash
   cp docker/.env.template docker/.env
   # Edit docker/.env to set POSTGRES_PASSWORD, ADMIN_BOOTSTRAP_* and optional provider tokens
   ```

3. Launch the complete development stack:
   ```bash
   docker compose -f docker/compose.yaml up -d --build
   ```

### Production Setup (Pre-Built GHCR Images)

To deploy without building from source, use the standalone configuration in the `prod/` directory:

```bash
cd prod
cp .env.template .env
# Fill in the REQUIRED values: POSTGRES_PASSWORD, ADMIN_BOOTSTRAP_EMAIL/PASSWORD, SECURITY_CORS_ALLOWED_ORIGINS
docker compose -f docker-compose.prod.yml up -d
```

See [prod/README.md](prod/README.md) for details, including the fully documented `docker-compose.prod.full.yml` and upgrade notes. In production only the frontend port is published; the API, PostgreSQL, and Redis stay on the internal Docker network. Session cookies are `Secure` by default, so serve the frontend over HTTPS (TLS reverse proxy).

### Exposed Services & Ports

| Service       | Development (`docker/compose.yaml`) | Production (`prod/docker-compose.prod*.yml`) |
|---------------|-------------------------------------|----------------------------------------------|
| Web Dashboard | `http://localhost:3000` (`FRONTEND_PORT`) | `http://localhost:3000` (`FRONTEND_PORT`) |
| Backend API   | `http://localhost:8100` (`API_PORT`) | Internal Docker network only (`api:8100`) |
| PostgreSQL    | `localhost:5432` (`POSTGRES_DB_PORT`) | Internal Docker network only (`postgres:5432`) |
| Redis         | `localhost:6379` (`REDIS_PORT`) | Internal Docker network only (`redis:6379`) |

### First Login & User Onboarding

1. Open [http://localhost:3000](http://localhost:3000) and sign in with the `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` credentials configured in `.env`.
2. From the **Admin** page, create additional team accounts with `ADMIN`, `MEMBER`, or `VIEWER` roles. Newly created users start in `PENDING` status and activate their accounts (`PENDING` → `ACTIVE`) via the password activation flow on first login.

To stop the services:
```bash
# Development stack
docker compose -f docker/compose.yaml down
# Production stack (run inside prod/)
docker compose -f docker-compose.prod.yml down
# Add -v to also drop persistent database and cache volumes
```

## Configuration

All configuration is provided through environment variables (see `docker/.env.template` for development and `prod/.env.template` for production). Only the credentials for the integrations you intend to use are required.

> **Production Compose Scope:** `prod/docker-compose.prod.yml` (plug-and-play) only forwards core settings (database, `ADMIN_BOOTSTRAP_*`, `SECURITY_CORS_ALLOWED_ORIGINS`, provider tokens, `FRONTEND_PORT`, `COMPOSE_PROJECT_NAME`, and image overrides) and relies on the safe defaults in `application.properties`. To override session, cookie, Redis, cache, password encoder, Flyway, or custom provider base URL settings in production, use **`prod/docker-compose.prod.full.yml`** (marked with `*` below).

### Deployment & Host Ports

| Variable                    | Default                                          | Scope         | Description |
|-----------------------------|--------------------------------------------------|---------------|-------------|
| `FRONTEND_PORT`             | `3000`                                           | Dev & Prod    | Host port mapped to the Next.js web dashboard. |
| `API_PORT`                  | `8100`                                           | Dev only      | Host port mapped to the Spring Boot API. |
| `POSTGRES_DB_PORT`          | `5432`                                           | Dev only      | Host port mapped to PostgreSQL. |
| `REDIS_PORT`                | `6379`                                           | Dev only      | Host port mapped to Redis. |
| `COMPOSE_PROJECT_NAME`      | `commitlens-prod`                                | Prod only     | Docker Compose project name (prefixes containers, networks, and volumes). |
| `COMMITLENS_API_IMAGE`      | `ghcr.io/demirhany/commit-lens/backend:latest`   | Prod only     | Backend container image (pin a version tag in production). |
| `COMMITLENS_FRONTEND_IMAGE` | `ghcr.io/demirhany/commit-lens/frontend:latest`  | Prod only     | Frontend container image (pin a version tag in production). |

### Database Configuration (PostgreSQL)

| Variable            | Default      | Description |
|---------------------|--------------|-------------|
| `POSTGRES_USER`     | `postgres`   | PostgreSQL username. |
| `POSTGRES_PASSWORD` | *(required)* | PostgreSQL password. |
| `POSTGRES_DB`       | `commitlens` | PostgreSQL database name. |

### Authentication, Session & Security

| Variable                                  | Default                                                         | Description |
|-------------------------------------------|-----------------------------------------------------------------|-------------|
| `ADMIN_BOOTSTRAP_EMAIL`                   | *(empty)*                                                       | Email of the initial ADMIN account created on first start. Both email and password are required, otherwise no admin is created. |
| `ADMIN_BOOTSTRAP_PASSWORD`                | *(empty)*                                                       | Password of the initial ADMIN account. |
| `ADMIN_BOOTSTRAP_DISPLAY_NAME`\*          | `System Admin`                                                  | Display name of the initial admin. |
| `SECURITY_CORS_ALLOWED_ORIGINS`           | `http://localhost:3000` (`http://localhost:3000,http://127.0.0.1:3000` in dev compose) | Comma-separated browser origin(s) of the frontend; must match exactly (**required** in production compose). |
| `SERVER_SERVLET_SESSION_TIMEOUT`\*        | `14d`                                                           | Server-side idle session timeout. |
| `SERVER_SERVLET_SESSION_COOKIE_MAX_AGE`\* | `14d`                                                           | Max-Age of the session cookie in the browser. |
| `SERVER_SERVLET_SESSION_COOKIE_SECURE`\*  | `true`                                                          | Send the session cookie over HTTPS only (the dev stack and `local/` template set `false`). |
| `SERVER_FORWARD_HEADERS_STRATEGY`\*       | `framework`                                                     | Honor `X-Forwarded-*` headers from a reverse proxy. |

### Provider Credentials

| Variable                 | Required when             | Description |
|--------------------------|---------------------------|-------------|
| `GITHUB_TOKEN`           | Using GitHub              | Personal Access Token. **Classic PAT:** `repo` scope (or `public_repo` for public repos). **Fine-grained PAT:** read-only access to *Contents* and *Metadata*. |
| `GITHUB_BASE_URL`\*      | Self-hosted GitHub only   | GitHub API base URL (default: `https://api.github.com`). Override for GitHub Enterprise Server. |
| `BITBUCKET_TOKEN`        | Using Bitbucket           | Bitbucket access token with `repository:read` permission (workspace or repository access token). |
| `BITBUCKET_WORKSPACE`    | Using Bitbucket           | Workspace slug, e.g. `my-team` from `bitbucket.org/my-team/`. |
| `BITBUCKET_BASE_URL`\*   | Self-hosted Bitbucket only | Bitbucket API base URL (default: `https://api.bitbucket.org/2.0`). |
| `JIRA_BASE_URL`          | Using Jira tracing        | Your Atlassian site, e.g. `https://your-company.atlassian.net`. |
| `JIRA_EMAIL`             | Using Jira tracing        | Email address of the Atlassian account that owns the API token. |
| `JIRA_TOKEN`             | Using Jira tracing        | API token from [id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens). |

### Advanced Options

The complete list of backend variables (Redis, Spring Session, password hashing, Flyway, CORS, ...) with descriptions and defaults is documented in [`prod/docker-compose.prod.full.yml`](prod/docker-compose.prod.full.yml). In production, these overrides require `docker-compose.prod.full.yml`:

| Variable                       | Default                         | Description |
|--------------------------------|---------------------------------|-------------|
| `SPRING_CACHE_TYPE`\*          | `redis`                         | Set to `none` to disable caching. |
| `SPRING_DATA_REDIS_HOST`\*     | `localhost` (`redis` in Docker) | Redis host. |
| `SPRING_DATA_REDIS_PORT`\*     | `6379`                          | Redis port. |
| `SPRING_DATA_REDIS_PASSWORD`\* | *(empty)*                       | Redis password, if required. |
| `PASSWORD_ENCODER_TYPE`\*      | `bcrypt`                        | Password hashing algorithm (`bcrypt` or `argon2`). |

> **Note:** The frontend proxies `/api/*` to `http://api:8100`. This target is baked into the frontend image at build time and cannot be changed through environment variables at runtime.

> **Security Notice:** Never commit `.env` or `local/commitlens-api.properties` files. Use tokens with the minimum read-only permissions required.

## Local Development

**Prerequisites:** JDK 21+, Node.js 22+, and running Redis and PostgreSQL instances.

1. Launch the infrastructure services standalone (make sure `docker/.env` exists):
   ```bash
   docker compose --env-file docker/.env -f docker/infra/compose.yaml up -d
   ```

2. Create your local backend properties override (git-ignored, auto-loaded from both the repo root and `commitlens-api/`, with `server.servlet.session.cookie.secure=false` preconfigured for local HTTP):
   ```bash
   cp local/commitlens-api.properties.template local/commitlens-api.properties
   # Fill in spring.datasource.password, admin.bootstrap.email/password, and optional provider tokens
   ```

### Backend (Spring Boot)

```bash
cd commitlens-api
./mvnw spring-boot:run        # http://localhost:8100
./mvnw test                   # run test suite
```

### Frontend (Next.js)

```bash
cd commitlens-frontend
npm install
npm run dev                   # http://localhost:3000
```

## Contributing

Issues and pull requests are welcome. Please use [Conventional Commits](https://www.conventionalcommits.org/) for your commit messages and ensure `./mvnw test` and `npm run build` pass before opening a PR.

## License

Distributed under the [MIT License](LICENSE).