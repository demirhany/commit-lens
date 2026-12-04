package com.commitlens.commitlensapi.user.api

import com.commitlens.commitlensapi.user.api.dto.PasswordActivationResult
import com.commitlens.commitlensapi.user.api.dto.PasswordChangeResult
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.api.dto.UserLocalCredentialsDto
import com.commitlens.commitlensapi.user.api.dto.UserNewPasswordActivationDto
import com.commitlens.commitlensapi.user.api.dto.UserPasswordChangeDto
import com.commitlens.commitlensapi.user.api.dto.VerificationLocalCredentialsResult
import java.time.Instant
import java.util.UUID

interface UserApi {
    fun findById(id: UUID): UserDto?
    fun findByEmail(email: String): UserDto?

    fun verifyLocalCredentials(credentials: UserLocalCredentialsDto): VerificationLocalCredentialsResult
    fun activateWithNewPassword(credentials: UserNewPasswordActivationDto): PasswordActivationResult
    fun changePassword(credentials: UserPasswordChangeDto): PasswordChangeResult
    fun updateLastLoginAt(userId: UUID, loginAt: Instant)
}
