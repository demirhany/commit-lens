package com.commitlens.commitlensapi.user.internal.controller

import com.commitlens.commitlensapi.core.model.base.ApiResponse
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.internal.service.UserService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.security.Principal
import java.util.UUID

/**
 * This controller provides endpoints for user-related operations.
 */
@RestController
@RequestMapping("/api/user")
class UserController(
    private val userService: UserService
) {

    @GetMapping("/me")
    fun getCurrentUser(
        principal: Principal
    ): ApiResponse<UserDto> {
        val userId = UUID.fromString(principal.name)
        val user = userService.getActiveUserById(userId)
        return ApiResponse.success(user)
    }
}
