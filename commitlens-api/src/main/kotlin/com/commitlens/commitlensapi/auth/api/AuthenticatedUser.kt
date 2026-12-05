package com.commitlens.commitlensapi.auth.api

import com.commitlens.commitlensapi.user.api.UserRole
import java.util.UUID

data class AuthenticatedUser(
    val id: UUID,
    val email: String,
    val displayName: String,
    val role: UserRole
)
