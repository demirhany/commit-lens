package com.commitlens.commitlensapi.user.api

enum class UserRole {
    ADMIN,
    MEMBER,
    VIEWER,
}

enum class UserStatus {
    ACTIVE,
    PENDING, // User has been added by admin but has not changed their password yet
    DISABLED,
}
