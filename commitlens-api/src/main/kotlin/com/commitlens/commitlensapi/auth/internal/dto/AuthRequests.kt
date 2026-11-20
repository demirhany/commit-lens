package com.commitlens.commitlensapi.auth.internal.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class LoginRequest(
    val email: String,
    val password: String
)

data class PasswordActivationRequest(
    val email: String,
    val temporaryPassword: String,
    val newPassword: String
)

data class ChangePasswordRequest(
    @field:NotBlank(message = "Current password is required")
    val currentPassword: String,

    @field:NotBlank(message = "New password is required")
    @field:Size(min = 8, max = 128, message = "New password must be between 8 and 128 characters")
    val newPassword: String
)
