package com.commitlens.commitlensapi.user.internal.dto

import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class UserCreateRequest(
    @field:NotBlank(message = "Email is required")
    @field:Email(message = "Invalid email format")
    @field:Size(min = 2, max = 255, message = "Email must not exceed 255 characters")
    val email: String,

    @field:NotBlank(message = "Display name is required")
    @field:Size(min = 3, max = 255, message = "Display name must be between 3 and 255 characters")
    val displayName: String,

    @field:NotBlank(message = "Password is required")
    @field:Size(min = 8, max = 128, message = "Password must be between 8 and 128 characters")
    val password: String,

    val role: UserRole,
    val status: UserStatus = UserStatus.PENDING
) {
    override fun toString(): String = "UserCreateRequest(email='$email', displayName='$displayName'," +
            " password='********', role=$role, status=$status)"
}

data class UserUpdateRequest(
    @field:Email(message = "Invalid email format")
    @field:Size(min = 2, max = 255, message = "Email must not exceed 255 characters")
    val email: String?,

    @field:Size(min = 3, max = 255, message = "Display name must be between 3 and 255 characters")
    val displayName: String?,
)

data class UserPasswordResetRequest(
    @field:NotBlank(message = "New password is required")
    @field:Size(min = 8, max = 128, message = "New password must be between 8 and 128 characters")
    val newPassword: String,
) {
    override fun toString(): String = "UserPasswordResetRequest(newPassword='********')"
}

data class UserStatusChangeRequest(
    val newStatus: UserStatus,
)

data class UserRoleChangeRequest(
    val newRole: UserRole,
)
