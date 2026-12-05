# CommitLens

CommitLens is a lightweight, self-hosted analytics engine that turns raw Git commit history from GitHub and Bitbucket into actionable insights. It parses every commit against the [Conventional Commits](https://www.conventionalcommits.org/) specification or custom team-defined specifications, traces Jira issues back to the code that implemented them, and secures team workspaces with session-based authentication and role-based access control.

```mermaid
flowchart TD
    User([Developer / Browser]) -->|HTTPS via Reverse Proxy| Frontend[commitlens-frontend<br/>Next.js 16]

    subgraph DockerNetwork [Docker Compose Internal Network]
        Frontend -->|Internal Rewrite / api:8100| API[commitlens-api<br/>Spring Boot 4.1 + Kotlin]
        API <-->|Cache & Indexed Sessions| Redis[(Redis 8)]
        API <-->|Users, Specifications & Flyway| Postgres[(PostgreSQL 16)]
    end

    API -->|Search & Diffs| GitHub[GitHub API]
    API -->|Diffstats| Bitbucket[Bitbucket API]
    API -->|Dev-Status| Jira[Atlassian Jira]
```

---

## Architecture & Tech Stack

| Layer            | Technology                                                                                               |
|------------------|----------------------------------------------------------------------------------------------------------|
| Frontend         | Next.js 16 (App Router, Standalone Build), Tailwind CSS, Lucide Icons, Recharts                          |
| Backend          | Kotlin 2.3, Spring Boot 4.1, Spring Modulith, Spring Security, Spring Data JPA / Hibernate, Log4j2       |
| Database         | PostgreSQL 16 (Users, specifications & Flyway SQL migrations), H2 (In-memory test database)              |
| Cache & Sessions | Redis 8+ (Client-level caching with `CustomKeyGenerator` + Spring Session indexed HTTP session store)    |

```
commit-lens/
├── commitlens-api/        # Spring Boot + Kotlin REST API (internal port 8100)
├── commitlens-frontend/   # Next.js dashboard with collapsible sidebar (port 3000)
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

The backend uses a modular monolith architecture with Spring Modulith boundaries (`auth`, `user`, `specification`, `provider`, `jira`, `parser`, `core`) and provider strategy patterns (`GitProvider`, `SearchableGitProvider`, `RepositoryAwareGitProvider`), enabling clean extension to new Git hosting platforms and issue trackers.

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
   docker compose -f docker/compose.yaml up -d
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

| Service       | URL                   |
|---------------|-----------------------|
| Web Dashboard | http://localhost:3000 |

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

### Database Configuration (PostgreSQL)

| Variable            | Default      | Description |
|---------------------|--------------|-------------|
| `POSTGRES_USER`     | `postgres`   | PostgreSQL username. |
| `POSTGRES_PASSWORD` | *(required)* | PostgreSQL password. |
| `POSTGRES_DB`       | `commitlens` | PostgreSQL database name. |
| `POSTGRES_DB_PORT`  | `5432`       | Host port mapped to PostgreSQL (**development stack only**; not published in production). |

### Authentication, Session & Security

| Variable                                | Default                 | Description |
|-----------------------------------------|-------------------------|-------------|
| `ADMIN_BOOTSTRAP_EMAIL`                 | *(empty)*               | Email of the initial ADMIN account created on first start. Both email and password are required, otherwise no admin is created. |
| `ADMIN_BOOTSTRAP_PASSWORD`              | *(empty)*               | Password of the initial ADMIN account. |
| `ADMIN_BOOTSTRAP_DISPLAY_NAME`          | `System Admin`          | Display name of the initial admin. |
| `SECURITY_CORS_ALLOWED_ORIGINS`         | `http://localhost:3000` | Comma-separated browser origin(s) of the frontend; must match exactly (production compose requires it). |
| `SERVER_SERVLET_SESSION_TIMEOUT`        | `14d`                   | Server-side idle session timeout. |
| `SERVER_SERVLET_SESSION_COOKIE_MAX_AGE` | `14d`                   | Max-Age of the session cookie in the browser. |
| `SERVER_SERVLET_SESSION_COOKIE_SECURE`  | `true`                  | Send the session cookie over HTTPS only (the dev stack and `local/` template set `false`). |
| `SERVER_FORWARD_HEADERS_STRATEGY`       | `framework`             | Honor `X-Forwarded-*` headers from a reverse proxy. |

### Provider Credentials

| Variable              | Required when             | Description |
|-----------------------|---------------------------|-------------|
| `GITHUB_TOKEN`        | Using GitHub              | Personal Access Token. **Classic PAT:** `repo` scope (or `public_repo` for public repos). **Fine-grained PAT:** read-only access to *Contents* and *Metadata*. |
| `BITBUCKET_TOKEN`     | Using Bitbucket           | Bitbucket access token with `repository:read` permission (workspace or repository access token). |
| `BITBUCKET_WORKSPACE` | Using Bitbucket           | Workspace slug, e.g. `my-team` from `bitbucket.org/my-team/`. |
| `JIRA_BASE_URL`       | Using Jira tracing        | Your Atlassian site, e.g. `https://your-company.atlassian.net`. |
| `JIRA_EMAIL`          | Using Jira tracing        | Email address of the Atlassian account that owns the API token. |
| `JIRA_TOKEN`          | Using Jira tracing        | API token from [id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens). |

### Advanced Options

The complete list of backend variables (Redis, Spring Session, password hashing, Flyway, CORS, ...) with descriptions and defaults is documented in [`prod/docker-compose.prod.full.yml`](prod/docker-compose.prod.full.yml). Frequently used ones:

| Variable                     | Default                         | Description |
|------------------------------|---------------------------------|-------------|
| `SPRING_CACHE_TYPE`          | `redis`                         | Set to `none` to disable caching. |
| `SPRING_DATA_REDIS_HOST`     | `localhost` (`redis` in Docker) | Redis host. |
| `SPRING_DATA_REDIS_PORT`     | `6379`                          | Redis port. |
| `SPRING_DATA_REDIS_PASSWORD` | *(empty)*                       | Redis password, if required. |
| `PASSWORD_ENCODER_TYPE`      | `bcrypt`                        | Password hashing algorithm (`bcrypt` or `argon2`). |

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