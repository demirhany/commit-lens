# CommitLens - Production Deployment Guide

This directory allows you to quickly deploy and run CommitLens without cloning or building the source code, using official pre-built images from GitHub Container Registry (GHCR).

## Contents

- `docker-compose.prod.yml`: **Plug-and-play** production compose file with recommended secure defaults. Configure only required secrets, domain/CORS, initial admin credentials, and optional integration tokens.
- `docker-compose.prod.full.yml`: **Full configuration** production compose file exposing every environment variable from `application.properties` with inline documentation.
- `.env.template`: Comprehensive environment variables template compatible with both compose files.

## Quick Start

### 1. Configure Environment Variables

Copy `.env.template` to `.env`:

```bash
cp .env.template .env
```

Open `.env` and fill in the values marked `REQUIRED` (left blank on purpose, so Compose refuses to start with a forgotten value):
- `POSTGRES_PASSWORD`: Strong database password
- `ADMIN_BOOTSTRAP_EMAIL` & `ADMIN_BOOTSTRAP_PASSWORD`: Initial admin account credentials (both are needed, otherwise no admin is created)
- `SECURITY_CORS_ALLOWED_ORIGINS`: Public origin of the frontend exactly as typed in the browser (e.g. `https://commitlens.example.com`). A mismatch makes login requests fail with `Invalid CORS request`.
- Optional integration tokens (GitHub, Bitbucket, Jira)

> **HTTPS:** Session cookies are `Secure` by default, so serve the frontend over HTTPS (TLS reverse proxy in front of `FRONTEND_PORT`). `http://localhost:3000` also works in most browsers. For plain-HTTP deployments on other hosts use `docker-compose.prod.full.yml` and set `SERVER_SERVLET_SESSION_COOKIE_SECURE=false`.

### 2. Start the Containers

**Option A — Plug-and-Play (Recommended):**
```bash
docker compose -f docker-compose.prod.yml up -d
```

**Option B — Full Configuration (All Backend Settings Exposed):**
```bash
docker compose -f docker-compose.prod.full.yml up -d
```

### 3. Verify Services

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f
```

### 4. Access the Application

- **Frontend (Web UI)**: [http://localhost:3000](http://localhost:3000) (put a TLS reverse proxy in front of it in production)
- **Backend API, PostgreSQL & Redis**: Isolated on the internal Docker network (not exposed to the host). The frontend proxies `/api/*` requests to the API at `http://api:8100`; this target is baked into the frontend image at build time and cannot be changed via environment variables.

### 5. Stopping the Services

To stop running containers:
```bash
docker compose -f docker-compose.prod.yml down
```

To stop containers and remove persistent database and cache volumes:
```bash
docker compose -f docker-compose.prod.yml down -v
```

## Upgrading from an earlier release

- The database schema is now managed by Flyway and Hibernate runs with `ddl-auto=validate` (previously `update`). Back up your database before upgrading; existing databases are baselined automatically.
- PostgreSQL (`5432`), Redis (`6379`) and the API (`8100`) are no longer published on the host. Tools that connected to those ports directly (backup scripts, DB clients) must run inside the Docker network, e.g. `docker compose exec postgres psql ...`.
- Container names are generated from the project name (e.g. `commitlens-prod-api-1`) instead of fixed `commitlens-*` names. Keep `COMPOSE_PROJECT_NAME=commitlens-prod` to reuse the existing volumes.
- Sessions now last 14 days by default (`SERVER_SERVLET_SESSION_TIMEOUT` / `SERVER_SERVLET_SESSION_COOKIE_MAX_AGE`).
