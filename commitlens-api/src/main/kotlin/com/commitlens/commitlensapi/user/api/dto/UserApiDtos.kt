package com.commitlens.commitlensapi.user.api.dto

import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import java.util.UUID

data class UserDto(
    val id: UUID,
    val email: String,
    val displayName: String,
    val role: UserRole,
    val status: UserStatus,
    val lastLoginAt: String?,
)

data class UserLocalCredentialsDto(
    val email: String,
    val password: String,
) {
    override fun toString(): String = "UserLocalCredentialsDto(email='$email', password='********')"
}

data class UserNewPasswordActivationDto(
    val email: String,
    val newPassword: String,
) {
    override fun toString(): String = "UserNewPasswordActivationDto(email='$email', newPassword='********')"
}