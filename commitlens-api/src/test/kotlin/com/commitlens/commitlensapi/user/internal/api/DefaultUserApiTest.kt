package com.commitlens.commitlensapi.user.internal.api

import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.api.dto.PasswordActivationResult
import com.commitlens.commitlensapi.user.api.dto.UserLocalCredentialsDto
import com.commitlens.commitlensapi.user.api.dto.UserNewPasswordActivationDto
import com.commitlens.commitlensapi.user.api.dto.VerificationLocalCredentialsResult
import com.commitlens.commitlensapi.user.internal.entity.User
import com.commitlens.commitlensapi.user.internal.repository.UserRepository
import io.mockk.clearAllMocks
import io.mockk.every
import io.mockk.just
import io.mockk.mockk
import io.mockk.runs
import io.mockk.verify
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import org.springframework.security.crypto.password.PasswordEncoder
import java.time.Instant
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertIs

class DefaultUserApiTest {

    private val userRepository: UserRepository = mockk()
    private val passwordEncoder: PasswordEncoder = mockk()
    private val userApi = DefaultUserApi(userRepository, passwordEncoder)

    @BeforeEach
    fun setUp() = clearAllMocks()

    private fun sampleUser(
        id: UUID = UUID.randomUUID(),
        email: String = "user@example.com",
        displayName: String = "Test User",
        passwordHash: String = "{bcrypt}hashed-password",
        role: UserRole = UserRole.MEMBER,
        status: UserStatus = UserStatus.ACTIVE,
        deleted: Boolean = false
    ) = User(
        id = id,
        email = email,
        displayName = displayName,
        passwordHash = passwordHash,
        role = role,
        status = status,
        deleted = deleted
    )

    @Nested
    inner class VerifyLocalCredentials {

        @Test
        fun `returns Verified for ACTIVE user with matching password`() {
            val user = sampleUser(status = UserStatus.ACTIVE)
            every { userRepository.findByEmailAndDeletedFalse("user@example.com") } returns user
            every { passwordEncoder.matches("ValidPass123!", user.passwordHash) } returns true

            val result = userApi.verifyLocalCredentials(
                UserLocalCredentialsDto(email = "  User@Example.COM ", password = "ValidPass123!")
            )

            val verified = assertIs<VerificationLocalCredentialsResult.Verified>(result)
            assertEquals(user.id, verified.user.id)
            assertEquals(UserStatus.ACTIVE, verified.user.status)
        }

        @Test
        fun `returns PendingActivation for PENDING user with matching temporary password`() {
            val pendingUser = sampleUser(status = UserStatus.PENDING)
            every { userRepository.findByEmailAndDeletedFalse("user@example.com") } returns pendingUser
            every { passwordEncoder.matches("TempPass123!", pendingUser.passwordHash) } returns true

            val result = userApi.verifyLocalCredentials(
                UserLocalCredentialsDto(email = "user@example.com", password = "TempPass123!")
            )

            val pending = assertIs<VerificationLocalCredentialsResult.PendingActivation>(result)
            assertEquals(pendingUser.id, pending.user.id)
            assertEquals(UserStatus.PENDING, pending.user.status)
        }

        @Test
        fun `returns InvalidCredentials for DISABLED user even when password matches`() {
            val disabledUser = sampleUser(status = UserStatus.DISABLED)
            every { userRepository.findByEmailAndDeletedFalse("user@example.com") } returns disabledUser
            every { passwordEncoder.matches("ValidPass123!", disabledUser.passwordHash) } returns true

            val result = userApi.verifyLocalCredentials(
                UserLocalCredentialsDto(email = "user@example.com", password = "ValidPass123!")
            )

            assertIs<VerificationLocalCredentialsResult.InvalidCredentials>(result)
        }

        @Test
        fun `returns InvalidCredentials for soft-deleted or unknown user`() {
            every { userRepository.findByEmailAndDeletedFalse("deleted@example.com") } returns null

            val result = userApi.verifyLocalCredentials(
                UserLocalCredentialsDto(email = "deleted@example.com", password = "AnyPassword123!")
            )

            assertIs<VerificationLocalCredentialsResult.InvalidCredentials>(result)
            verify(exactly = 0) { passwordEncoder.matches(any(), any()) }
        }
    }

    @Nested
    inner class ActivateWithNewPassword {

        @Test
        fun `rejects activation when new password is the same as temporary password`() {
            val pendingUser = sampleUser(status = UserStatus.PENDING, passwordHash = "{bcrypt}temp-hash")
            every { userRepository.findByEmailAndDeletedFalse("user@example.com") } returns pendingUser
            every { passwordEncoder.matches("TempPass123!", "{bcrypt}temp-hash") } returns true

            val result = userApi.activateWithNewPassword(
                UserNewPasswordActivationDto(
                    email = "user@example.com",
                    temporaryPassword = "TempPass123!",
                    newPassword = "TempPass123!"
                )
            )

            assertIs<PasswordActivationResult.SameAsTemporaryPassword>(result)
            assertEquals(UserStatus.PENDING, pendingUser.status)
            verify(exactly = 0) { userRepository.save(any()) }
        }

        @Test
        fun `activates PENDING user with a distinct new password`() {
            val pendingUser = sampleUser(status = UserStatus.PENDING, passwordHash = "{bcrypt}temp-hash")
            every { userRepository.findByEmailAndDeletedFalse("user@example.com") } returns pendingUser
            every { passwordEncoder.matches("TempPass123!", "{bcrypt}temp-hash") } returns true
            every { passwordEncoder.matches("NewStrongPass123!", "{bcrypt}temp-hash") } returns false
            every { passwordEncoder.encode("NewStrongPass123!") } returns "{bcrypt}new-hash"
            every { userRepository.save(pendingUser) } returns pendingUser

            val result = userApi.activateWithNewPassword(
                UserNewPasswordActivationDto(
                    email = "user@example.com",
                    temporaryPassword = "TempPass123!",
                    newPassword = "NewStrongPass123!"
                )
            )

            val activated = assertIs<PasswordActivationResult.Activated>(result)
            assertEquals(UserStatus.ACTIVE, activated.user.status)
            assertEquals("{bcrypt}new-hash", pendingUser.passwordHash)
            verify(exactly = 1) { userRepository.save(pendingUser) }
        }

        @Test
        fun `returns InvalidCredentials when activating a DISABLED or soft-deleted user`() {
            val disabledUser = sampleUser(status = UserStatus.DISABLED)
            every { userRepository.findByEmailAndDeletedFalse("disabled@example.com") } returns disabledUser
            every { userRepository.findByEmailAndDeletedFalse("deleted@example.com") } returns null

            val disabledResult = userApi.activateWithNewPassword(
                UserNewPasswordActivationDto(
                    email = "disabled@example.com",
                    temporaryPassword = "TempPass123!",
                    newPassword = "NewStrongPass123!"
                )
            )
            val deletedResult = userApi.activateWithNewPassword(
                UserNewPasswordActivationDto(
                    email = "deleted@example.com",
                    temporaryPassword = "TempPass123!",
                    newPassword = "NewStrongPass123!"
                )
            )

            assertIs<PasswordActivationResult.InvalidCredentials>(disabledResult)
            assertIs<PasswordActivationResult.InvalidCredentials>(deletedResult)
            verify(exactly = 0) { userRepository.save(any()) }
        }
    }

    @Nested
    inner class UpdateLastLoginAt {

        @Test
        fun `delegates directly to repository updateLastLoginAt query without calling save`() {
            val userId = UUID.randomUUID()
            val loginAt = Instant.parse("2026-12-03T12:00:00Z")
            every { userRepository.updateLastLoginAt(userId, loginAt) } just runs

            userApi.updateLastLoginAt(userId, loginAt)

            verify(exactly = 1) { userRepository.updateLastLoginAt(userId, loginAt) }
            verify(exactly = 0) { userRepository.save(any()) }
        }
    }
}
