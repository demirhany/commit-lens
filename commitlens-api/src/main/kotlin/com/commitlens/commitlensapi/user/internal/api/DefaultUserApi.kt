package com.commitlens.commitlensapi.user.internal.api

import com.commitlens.commitlensapi.user.api.UserApi
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.api.dto.PasswordActivationResult
import com.commitlens.commitlensapi.user.api.dto.PasswordChangeResult
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.api.dto.UserLocalCredentialsDto
import com.commitlens.commitlensapi.user.api.dto.UserNewPasswordActivationDto
import com.commitlens.commitlensapi.user.api.dto.UserPasswordChangeDto
import com.commitlens.commitlensapi.user.api.dto.VerificationLocalCredentialsResult
import com.commitlens.commitlensapi.user.internal.entity.User
import com.commitlens.commitlensapi.user.internal.repository.UserRepository
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.util.UUID

@Service
class DefaultUserApi(
    private val userRepository: UserRepository, private val passwordEncoder: PasswordEncoder
) : UserApi {
    override fun findById(id: UUID): UserDto? {
        return userRepository.findByIdAndDeletedFalse(id)?.toDto()
    }

    override fun findByEmail(email: String): UserDto? {
        return userRepository.findByEmailAndDeletedFalse(normalizeEmail(email))?.toDto()
    }

    @Transactional
    override fun verifyLocalCredentials(credentials: UserLocalCredentialsDto): VerificationLocalCredentialsResult {
        val user = userRepository.findByEmailAndDeletedFalse(normalizeEmail(credentials.email))
            ?: return VerificationLocalCredentialsResult.InvalidCredentials
        if (!passwordEncoder.matches(
                credentials.password, user.passwordHash
            )
        ) return VerificationLocalCredentialsResult.InvalidCredentials

        return when (user.status) {
            UserStatus.ACTIVE -> {
                VerificationLocalCredentialsResult.Verified(user.toDto())
            }

            UserStatus.PENDING -> {
                VerificationLocalCredentialsResult.PendingActivation(user.toDto())
            }

            UserStatus.DISABLED -> {
                VerificationLocalCredentialsResult.InvalidCredentials
            }
        }
    }

    @Transactional
    override fun activateWithNewPassword(credentials: UserNewPasswordActivationDto): PasswordActivationResult {
        val user = userRepository.findByEmailAndDeletedFalse(normalizeEmail(credentials.email))
            ?: return PasswordActivationResult.InvalidCredentials

        if (user.status != UserStatus.PENDING) return PasswordActivationResult.InvalidCredentials
        if (!passwordEncoder.matches(
                credentials.temporaryPassword, user.passwordHash
            )
        ) return PasswordActivationResult.InvalidCredentials
        if (passwordEncoder.matches(credentials.newPassword, user.passwordHash)) {
            return PasswordActivationResult.SameAsTemporaryPassword
        }

        user.passwordHash = checkNotNull(passwordEncoder.encode(credentials.newPassword)) {
            "Password encoding failed"
        }
        user.status = UserStatus.ACTIVE
        user.lastLoginAt = Instant.now()
        userRepository.save(user)

        return PasswordActivationResult.Activated(user.toDto())
    }

    @Transactional
    override fun changePassword(credentials: UserPasswordChangeDto): PasswordChangeResult {
        val user =
            userRepository.findByIdAndDeletedFalse(credentials.userId) ?: return PasswordChangeResult.UserNotFound

        return when (user.status) {
            UserStatus.ACTIVE -> {
                if (!passwordEncoder.matches(
                        credentials.currentPassword,
                        user.passwordHash
                    )
                ) {
                    return PasswordChangeResult.InvalidCurrentPassword
                }
                if (
                    passwordEncoder.matches(
                        credentials.newPassword,
                        user.passwordHash
                    )
                ) {
                    return PasswordChangeResult.SameAsCurrentPassword
                }

                user.passwordHash = checkNotNull(passwordEncoder.encode(credentials.newPassword)) {
                    "Password encoding failed"
                }
                userRepository.save(user)
                PasswordChangeResult.Changed
            }

            UserStatus.PENDING -> PasswordChangeResult.PendingActivation
            UserStatus.DISABLED -> PasswordChangeResult.AccountDisabled
        }
    }

    /**
     * Updates the user's last login timestamp without triggering JPA auditing (`updatedAt`)
     * on the entity by executing the direct `@Modifying` update query.
     */
    @Transactional
    override fun updateLastLoginAt(userId: UUID, loginAt: Instant) {
        userRepository.updateLastLoginAt(userId, loginAt)
    }

    private fun normalizeEmail(email: String): String = email.trim().lowercase()

    private fun User.toDto() = UserDto(
        id = requireNotNull(id) { "Persisted User entity must have an id" },
        email = email,
        displayName = displayName,
        role = role,
        status = status,
        lastLoginAt = lastLoginAt
    )
}
