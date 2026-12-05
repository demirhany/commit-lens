package com.commitlens.commitlensapi.auth.internal.service

import com.commitlens.commitlensapi.auth.api.CurrentUserProvider
import com.commitlens.commitlensapi.auth.internal.dto.ChangePasswordRequest
import com.commitlens.commitlensapi.auth.internal.dto.LoginRequest
import com.commitlens.commitlensapi.auth.internal.dto.PasswordActivationRequest
import com.commitlens.commitlensapi.auth.internal.security.UserPrincipal
import com.commitlens.commitlensapi.core.exception.BadRequestException
import com.commitlens.commitlensapi.core.exception.UnauthorizedException
import com.commitlens.commitlensapi.user.api.UserApi
import com.commitlens.commitlensapi.user.api.dto.*
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler
import org.springframework.security.web.context.SecurityContextRepository
import org.springframework.security.web.csrf.CsrfTokenRepository
import org.springframework.session.FindByIndexNameSessionRepository
import org.springframework.session.Session
import org.springframework.stereotype.Service
import java.time.Instant

@Service
class AuthService(
    private val userApi: UserApi,
    private val securityContextRepository: SecurityContextRepository,
    private val csrfTokenRepository: CsrfTokenRepository,
    private val currentUserProvider: CurrentUserProvider,
    private val sessionRepository: FindByIndexNameSessionRepository<out Session>,
) {
    fun login(request: LoginRequest, httpRequest: HttpServletRequest, httpResponse: HttpServletResponse): UserDto {
        val verificationResult = userApi.verifyLocalCredentials(
            UserLocalCredentialsDto(
                email = request.email, password = request.password
            )
        )

        return when (verificationResult) {
            is VerificationLocalCredentialsResult.Verified -> {
                establishSession(verificationResult.user, httpRequest, httpResponse)
                val loginAt = Instant.now()
                userApi.updateLastLoginAt(verificationResult.user.id, loginAt)
                verificationResult.user.copy(lastLoginAt = loginAt)
            }

            is VerificationLocalCredentialsResult.PendingActivation -> {
                verificationResult.user
            }

            VerificationLocalCredentialsResult.InvalidCredentials -> {
                throw UnauthorizedException("Invalid credentials")
            }
        }
    }

    fun activatePassword(
        request: PasswordActivationRequest, httpRequest: HttpServletRequest, httpResponse: HttpServletResponse
    ): UserDto {
        val activationResult = userApi.activateWithNewPassword(
            UserNewPasswordActivationDto(
                email = request.email, temporaryPassword = request.temporaryPassword, newPassword = request.newPassword
            )
        )

        return when (activationResult) {
            is PasswordActivationResult.Activated -> {
                establishSession(activationResult.user, httpRequest, httpResponse)
                val loginAt = Instant.now()
                userApi.updateLastLoginAt(activationResult.user.id, loginAt)
                activationResult.user.copy(lastLoginAt = loginAt)
            }

            PasswordActivationResult.InvalidCredentials -> {
                throw UnauthorizedException("Invalid credentials")
            }

            PasswordActivationResult.SameAsTemporaryPassword -> {
                throw BadRequestException("New password cannot be the same as the temporary password")
            }
        }
    }

    fun logout(httpRequest: HttpServletRequest, httpResponse: HttpServletResponse) {
        SecurityContextLogoutHandler().logout(
            httpRequest, httpResponse, SecurityContextHolder.getContext().authentication
        )
        csrfTokenRepository.saveToken(null, httpRequest, httpResponse) // Clear CSRF token on logout
    }

    fun changePassword(
        request: ChangePasswordRequest, httpRequest: HttpServletRequest, httpResponse: HttpServletResponse
    ) {
        val currentUser = currentUserProvider.getCurrentUser()

        val result = userApi.changePassword(
            UserPasswordChangeDto(
                userId = currentUser.id, currentPassword = request.currentPassword, newPassword = request.newPassword
            )
        )

        when (result) {
            PasswordChangeResult.Changed -> {
                logout(httpRequest, httpResponse)
                sessionRepository.findByPrincipalName(currentUser.id.toString()).forEach { (sessionId, _) ->
                    sessionRepository.deleteById(sessionId)
                }
            }

            PasswordChangeResult.InvalidCurrentPassword -> {
                throw UnauthorizedException("Current password is incorrect")
            }

            PasswordChangeResult.SameAsCurrentPassword -> {
                throw BadRequestException("New password cannot be the same as the current password")
            }

            PasswordChangeResult.UserNotFound -> {
                logout(httpRequest, httpResponse)
                throw UnauthorizedException("User not found")
            }

            PasswordChangeResult.AccountDisabled, PasswordChangeResult.PendingActivation -> {
                logout(httpRequest, httpResponse)
                throw UnauthorizedException("Unauthorized action")
            }
        }
    }

    private fun establishSession(user: UserDto, httpRequest: HttpServletRequest, httpResponse: HttpServletResponse) {
        httpRequest.getSession(false)?.invalidate() // Invalidate any existing session to prevent session fixation

        val principal = UserPrincipal.from(user)
        val authentication = UsernamePasswordAuthenticationToken(principal, null, principal.authorities())
        val context = SecurityContextHolder.createEmptyContext().apply {
            this.authentication = authentication
        }

        SecurityContextHolder.setContext(context)
        securityContextRepository.saveContext(context, httpRequest, httpResponse)

        val newCsrfToken = csrfTokenRepository.generateToken(httpRequest)
        csrfTokenRepository.saveToken(newCsrfToken, httpRequest, httpResponse)
    }
}
