package com.commitlens.commitlensapi.auth.internal.service

import com.commitlens.commitlensapi.auth.api.AuthenticatedUser
import com.commitlens.commitlensapi.auth.api.CurrentUserProvider
import com.commitlens.commitlensapi.auth.internal.dto.ChangePasswordRequest
import com.commitlens.commitlensapi.auth.internal.dto.LoginRequest
import com.commitlens.commitlensapi.auth.internal.dto.PasswordActivationRequest
import com.commitlens.commitlensapi.core.exception.BadRequestException
import com.commitlens.commitlensapi.core.exception.UnauthorizedException
import com.commitlens.commitlensapi.user.api.UserApi
import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.api.dto.PasswordActivationResult
import com.commitlens.commitlensapi.user.api.dto.PasswordChangeResult
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.api.dto.UserLocalCredentialsDto
import com.commitlens.commitlensapi.user.api.dto.UserNewPasswordActivationDto
import com.commitlens.commitlensapi.user.api.dto.UserPasswordChangeDto
import com.commitlens.commitlensapi.user.api.dto.VerificationLocalCredentialsResult
import io.mockk.clearAllMocks
import io.mockk.every
import io.mockk.just
import io.mockk.mockk
import io.mockk.runs
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.mock.web.MockHttpServletResponse
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.context.SecurityContextRepository
import org.springframework.security.web.csrf.CsrfToken
import org.springframework.security.web.csrf.CsrfTokenRepository
import org.springframework.security.web.csrf.DefaultCsrfToken
import org.springframework.session.FindByIndexNameSessionRepository
import org.springframework.session.Session
import java.time.Instant
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull

class AuthServiceTest {

    private val userApi: UserApi = mockk()
    private val securityContextRepository: SecurityContextRepository = mockk()
    private val csrfTokenRepository: CsrfTokenRepository = mockk()
    private val currentUserProvider: CurrentUserProvider = mockk()
    private val sessionRepository: FindByIndexNameSessionRepository<Session> = mockk()

    private val authService = AuthService(
        userApi = userApi,
        securityContextRepository = securityContextRepository,
        csrfTokenRepository = csrfTokenRepository,
        currentUserProvider = currentUserProvider,
        sessionRepository = sessionRepository,
    )

    private val csrfToken: CsrfToken = DefaultCsrfToken("X-XSRF-TOKEN", "_csrf", "test-csrf-token")

    @BeforeEach
    fun setUp() {
        clearAllMocks()
        SecurityContextHolder.clearContext()
        every { securityContextRepository.saveContext(any(), any(), any()) } just runs
        every { csrfTokenRepository.generateToken(any()) } returns csrfToken
        every { csrfTokenRepository.saveToken(any(), any(), any()) } just runs
        every { userApi.updateLastLoginAt(any(), any()) } just runs
    }

    @AfterEach
    fun tearDown() {
        SecurityContextHolder.clearContext()
    }

    private fun sampleUserDto(
        id: UUID = UUID.randomUUID(),
        email: String = "user@example.com",
        displayName: String = "Test User",
        role: UserRole = UserRole.MEMBER,
        status: UserStatus = UserStatus.ACTIVE,
        lastLoginAt: Instant? = null
    ) = UserDto(
        id = id,
        email = email,
        displayName = displayName,
        role = role,
        status = status,
        lastLoginAt = lastLoginAt
    )

    @Nested
    inner class Login {

        @Test
        fun `establishes session and triggers updateLastLoginAt on successful login`() {
            val user = sampleUserDto(status = UserStatus.ACTIVE)
            val request = MockHttpServletRequest()
            val response = MockHttpServletResponse()
            val capturedLoginAt = slot<Instant>()

            every {
                userApi.verifyLocalCredentials(UserLocalCredentialsDto(user.email, "Secret123!"))
            } returns VerificationLocalCredentialsResult.Verified(user)
            every { userApi.updateLastLoginAt(user.id, capture(capturedLoginAt)) } just runs

            val result = authService.login(LoginRequest(user.email, "Secret123!"), request, response)

            assertEquals(user.id, result.id)
            assertEquals(capturedLoginAt.captured, result.lastLoginAt)
            verify(exactly = 1) { securityContextRepository.saveContext(any(), request, response) }
            verify(exactly = 1) { csrfTokenRepository.saveToken(csrfToken, request, response) }
            verify(exactly = 1) { userApi.updateLastLoginAt(user.id, capturedLoginAt.captured) }
        }

        @Test
        fun `blocks normal login session establishment for PENDING user`() {
            val pendingUser = sampleUserDto(status = UserStatus.PENDING)
            val request = MockHttpServletRequest()
            val response = MockHttpServletResponse()

            every {
                userApi.verifyLocalCredentials(UserLocalCredentialsDto(pendingUser.email, "TempPass123!"))
            } returns VerificationLocalCredentialsResult.PendingActivation(pendingUser)

            val result = authService.login(LoginRequest(pendingUser.email, "TempPass123!"), request, response)

            assertEquals(UserStatus.PENDING, result.status)
            assertNull(SecurityContextHolder.getContext().authentication)
            verify(exactly = 0) { securityContextRepository.saveContext(any(), any(), any()) }
            verify(exactly = 0) { csrfTokenRepository.saveToken(any(), any(), any()) }
            verify(exactly = 0) { userApi.updateLastLoginAt(any(), any()) }
        }

        @Test
        fun `throws UnauthorizedException when credentials are invalid, disabled, or soft-deleted`() {
            val request = MockHttpServletRequest()
            val response = MockHttpServletResponse()

            every {
                userApi.verifyLocalCredentials(UserLocalCredentialsDto("disabled@example.com", "Secret123!"))
            } returns VerificationLocalCredentialsResult.InvalidCredentials

            assertFailsWith<UnauthorizedException> {
                authService.login(LoginRequest("disabled@example.com", "Secret123!"), request, response)
            }

            assertNull(SecurityContextHolder.getContext().authentication)
            verify(exactly = 0) { securityContextRepository.saveContext(any(), any(), any()) }
            verify(exactly = 0) { userApi.updateLastLoginAt(any(), any()) }
        }
    }

    @Nested
    inner class ActivatePassword {

        @Test
        fun `establishes session and triggers updateLastLoginAt on successful activation`() {
            val activatedUser = sampleUserDto(status = UserStatus.ACTIVE)
            val request = MockHttpServletRequest()
            val response = MockHttpServletResponse()
            val capturedLoginAt = slot<Instant>()

            every {
                userApi.activateWithNewPassword(
                    UserNewPasswordActivationDto(
                        email = activatedUser.email,
                        temporaryPassword = "TempPass123!",
                        newPassword = "NewStrongPass123!"
                    )
                )
            } returns PasswordActivationResult.Activated(activatedUser)
            every { userApi.updateLastLoginAt(activatedUser.id, capture(capturedLoginAt)) } just runs

            val result = authService.activatePassword(
                PasswordActivationRequest(
                    email = activatedUser.email,
                    temporaryPassword = "TempPass123!",
                    newPassword = "NewStrongPass123!"
                ),
                request,
                response
            )

            assertEquals(activatedUser.id, result.id)
            assertEquals(capturedLoginAt.captured, result.lastLoginAt)
            verify(exactly = 1) { securityContextRepository.saveContext(any(), request, response) }
            verify(exactly = 1) { csrfTokenRepository.saveToken(csrfToken, request, response) }
            verify(exactly = 1) { userApi.updateLastLoginAt(activatedUser.id, capturedLoginAt.captured) }
        }

        @Test
        fun `throws BadRequestException when new password matches temporary password`() {
            val request = MockHttpServletRequest()
            val response = MockHttpServletResponse()

            every {
                userApi.activateWithNewPassword(
                    UserNewPasswordActivationDto(
                        email = "user@example.com",
                        temporaryPassword = "TempPass123!",
                        newPassword = "TempPass123!"
                    )
                )
            } returns PasswordActivationResult.SameAsTemporaryPassword

            assertFailsWith<BadRequestException> {
                authService.activatePassword(
                    PasswordActivationRequest(
                        email = "user@example.com",
                        temporaryPassword = "TempPass123!",
                        newPassword = "TempPass123!"
                    ),
                    request,
                    response
                )
            }

            verify(exactly = 0) { securityContextRepository.saveContext(any(), any(), any()) }
            verify(exactly = 0) { userApi.updateLastLoginAt(any(), any()) }
        }
    }

    @Nested
    inner class ChangePassword {

        @Test
        fun `revokes all user sessions and clears CSRF token after successful password change`() {
            val userId = UUID.randomUUID()
            val request = MockHttpServletRequest()
            val response = MockHttpServletResponse()
            val session1 = mockk<Session>()
            val session2 = mockk<Session>()

            every { currentUserProvider.getCurrentUser() } returns AuthenticatedUser(
                id = userId,
                email = "user@example.com",
                displayName = "Test User",
                role = UserRole.MEMBER
            )
            every {
                userApi.changePassword(
                    UserPasswordChangeDto(
                        userId = userId,
                        currentPassword = "OldPassword123!",
                        newPassword = "NewPassword123!"
                    )
                )
            } returns PasswordChangeResult.Changed
            every { sessionRepository.findByPrincipalName(userId.toString()) } returns mapOf(
                "sess-1" to session1,
                "sess-2" to session2
            )
            every { sessionRepository.deleteById(any()) } just runs

            authService.changePassword(
                ChangePasswordRequest(currentPassword = "OldPassword123!", newPassword = "NewPassword123!"),
                request,
                response
            )

            verify(exactly = 1) { csrfTokenRepository.saveToken(null, request, response) }
            verify(exactly = 1) { sessionRepository.findByPrincipalName(userId.toString()) }
            verify(exactly = 1) { sessionRepository.deleteById("sess-1") }
            verify(exactly = 1) { sessionRepository.deleteById("sess-2") }
        }

        @Test
        fun `does not revoke sessions when current password is invalid`() {
            val userId = UUID.randomUUID()
            val request = MockHttpServletRequest()
            val response = MockHttpServletResponse()

            every { currentUserProvider.getCurrentUser() } returns AuthenticatedUser(
                id = userId,
                email = "user@example.com",
                displayName = "Test User",
                role = UserRole.MEMBER
            )
            every { userApi.changePassword(any()) } returns PasswordChangeResult.InvalidCurrentPassword

            assertFailsWith<UnauthorizedException> {
                authService.changePassword(
                    ChangePasswordRequest(currentPassword = "WrongPass123!", newPassword = "NewPassword123!"),
                    request,
                    response
                )
            }

            verify(exactly = 0) { sessionRepository.findByPrincipalName(any()) }
            verify(exactly = 0) { sessionRepository.deleteById(any()) }
        }
    }
}
