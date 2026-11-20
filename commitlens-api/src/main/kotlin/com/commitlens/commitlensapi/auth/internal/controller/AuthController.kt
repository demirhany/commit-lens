package com.commitlens.commitlensapi.auth.internal.controller

import com.commitlens.commitlensapi.auth.internal.dto.ChangePasswordRequest
import com.commitlens.commitlensapi.auth.internal.dto.LoginRequest
import com.commitlens.commitlensapi.auth.internal.dto.PasswordActivationRequest
import com.commitlens.commitlensapi.auth.internal.service.AuthService
import com.commitlens.commitlensapi.core.model.base.ApiResponse
import com.commitlens.commitlensapi.user.api.dto.UserDto
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import jakarta.validation.Valid
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

// TODO: Update requests and response types of the endpoints to return appropriate data instead of Unit

@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val authService: AuthService,
) {

    @PostMapping("/login")
    fun login(
        @RequestBody loginRequest: LoginRequest,
        httpRequest: HttpServletRequest,
        httpResponse: HttpServletResponse
    ): ApiResponse<UserDto> {
        val user = authService.login(loginRequest, httpRequest, httpResponse)
        return ApiResponse.success(user)
    }

    @PostMapping("/logout")
    fun logout(
        httpRequest: HttpServletRequest,
        httpResponse: HttpServletResponse
    ): ApiResponse<Unit> {
        authService.logout(httpRequest, httpResponse)
        return ApiResponse.success("Logged out successfully")
    }

    @PostMapping("/activate-password")
    fun activatePassword(
        @RequestBody request: PasswordActivationRequest,
        httpRequest: HttpServletRequest,
        httpResponse: HttpServletResponse
    ): ApiResponse<UserDto> {
        val user = authService.activatePassword(request, httpRequest, httpResponse)
        return ApiResponse.success(user)
    }

    @PostMapping("change-password")
    fun changePassword(
        @Valid @RequestBody changePasswordRequest: ChangePasswordRequest,
        httpRequest: HttpServletRequest,
        httpResponse: HttpServletResponse
    ): ApiResponse<Unit> {
        authService.changePassword(changePasswordRequest, httpRequest, httpResponse)
        return ApiResponse.success("Password changed successfully")
    }
}
