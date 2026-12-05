package com.commitlens.commitlensapi.user.api.dto

import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import java.time.Instant
import java.util.UUID

data class UserDto(
    val id: UUID,
    val email: String,
    val displayName: String,
    val role: UserRole,
    val status: UserStatus,
    val lastLoginAt: Instant?,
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
    val temporaryPassword: String,
) {
    override fun toString(): String = "UserNewPasswordActivationDto(email='$email', newPassword='********', temporaryPassword='********')"
}

data class UserPasswordChangeDto(
    val userId: UUID,
    val currentPassword: String,
    val newPassword: String
) {
    override fun toString(): String = "UserPasswordChangeDto(userId=$userId, currentPassword='********', newPassword='********')"
}

sealed interface PasswordActivationResult {
    data class Activated(val user: UserDto) : PasswordActivationResult
    data object InvalidCredentials : PasswordActivationResult
    data object SameAsTemporaryPassword : PasswordActivationResult
}

sealed interface VerificationLocalCredentialsResult {
    data class Verified(val user: UserDto) : VerificationLocalCredentialsResult
    data class PendingActivation(val user: UserDto) : VerificationLocalCredentialsResult
    data object InvalidCredentials : VerificationLocalCredentialsResult
}

sealed interface PasswordChangeResult {
    data object Changed : PasswordChangeResult
    data object UserNotFound : PasswordChangeResult
    data object PendingActivation : PasswordChangeResult
    data object AccountDisabled : PasswordChangeResult
    data object InvalidCurrentPassword : PasswordChangeResult
    data object SameAsCurrentPassword : PasswordChangeResult
}
