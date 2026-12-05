-- Add users table for authentication and user management

CREATE TABLE users (
    id            UUID                     PRIMARY KEY,
    email         VARCHAR(255)             NOT NULL,
    display_name  VARCHAR(255)             NOT NULL,
    password_hash VARCHAR(255)             NOT NULL,
    role          VARCHAR(20)              NOT NULL,
    status        VARCHAR(20)              NOT NULL,
    last_login_at TIMESTAMP(6) WITH TIME ZONE,
    deleted       BOOLEAN                  NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT chk_users_role CHECK (role IN ('ADMIN', 'MEMBER', 'VIEWER')),
    CONSTRAINT chk_users_status CHECK (status IN ('ACTIVE', 'PENDING', 'DISABLED'))
);

CREATE INDEX idx_users_role_status_deleted
    ON users (role, status, deleted);
