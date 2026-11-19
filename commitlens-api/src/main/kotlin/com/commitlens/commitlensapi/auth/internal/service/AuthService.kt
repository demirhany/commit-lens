package com.commitlens.commitlensapi.auth.internal.service

import com.commitlens.commitlensapi.auth.internal.dto.LoginRequest
import com.commitlens.commitlensapi.auth.internal.security.UserPrincipal
import com.commitlens.commitlensapi.core.exception.UnauthorizedException
import com.commitlens.commitlensapi.user.api.UserApi
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.api.dto.UserLocalCredentialsDto
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.context.SecurityContextRepository
import org.springframework.stereotype.Service

@Service
class AuthService(
    private val userApi: UserApi,
    private val securityContextRepository: SecurityContextRepository
) {
    fun login(request: LoginRequest, httpRequest: HttpServletRequest, httpResponse: HttpServletResponse): UserDto {
        val user = userApi.verifyLocalCredentials(
            UserLocalCredentialsDto(
                email = request.email,
                password = request.password
            )
        ) ?: throw UnauthorizedException("Invalid credentials")

        if (user.status == UserStatus.ACTIVE) {
            establishSession(user, httpRequest, httpResponse)
        }

        return user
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
    }
}
