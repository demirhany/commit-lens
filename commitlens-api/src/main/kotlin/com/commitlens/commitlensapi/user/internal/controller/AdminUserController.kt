package com.commitlens.commitlensapi.user.internal.controller

import com.commitlens.commitlensapi.core.model.base.ApiResponse
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.internal.dto.UserCreateRequest
import com.commitlens.commitlensapi.user.internal.dto.UserPasswordResetRequest
import com.commitlens.commitlensapi.user.internal.dto.UserRoleChangeRequest
import com.commitlens.commitlensapi.user.internal.dto.UserStatusChangeRequest
import com.commitlens.commitlensapi.user.internal.dto.UserUpdateRequest
import com.commitlens.commitlensapi.user.internal.service.AdminUserService
import jakarta.validation.Valid
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.security.Principal
import java.util.UUID

/**
 * This controller provides administrative endpoints for managing users.
 * It is secured with @PreAuthorize to ensure that only users with the ADMIN role can access these endpoints.
 */
@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
class AdminUserController(
    private val adminUserService: AdminUserService
) {

    // TODO: apply pagination and filtering to the getAllUsers endpoint
    @GetMapping("")
    fun getAllUsers(): ApiResponse<List<UserDto>> {
        return ApiResponse.success(adminUserService.getAllUsers())
    }

    @PostMapping("")
    fun createUser(
        @Valid @RequestBody userCreateRequest: UserCreateRequest,
        principal: Principal
    ): ApiResponse<UserDto> {
        val actorId = UUID.fromString(principal.name)
        return ApiResponse.success(adminUserService.createUser(userCreateRequest, actorId))
    }

    @DeleteMapping("/{id}")
    fun deleteUser(
        @PathVariable id: UUID,
        principal: Principal
    ): ApiResponse<Unit> {
        val actorId = UUID.fromString(principal.name)
        adminUserService.safeDeleteUser(id, actorId)
        return ApiResponse.success("User deleted successfully")
    }

    @PostMapping("/{id}/reset-password")
    fun resetUserPassword(
        @PathVariable id: UUID,
        @Valid @RequestBody userPasswordResetRequest: UserPasswordResetRequest,
        principal: Principal
    ): ApiResponse<UserDto> {
        val actorId = UUID.fromString(principal.name)
        return ApiResponse.success(adminUserService.resetUserPassword(userPasswordResetRequest, id, actorId))
    }

    @PatchMapping("/{id}/status")
    fun changeUserStatus(
        @PathVariable id: UUID,
        @Valid @RequestBody userStatusChangeRequest: UserStatusChangeRequest,
        principal: Principal
    ): ApiResponse<UserDto> {
        val actorId = UUID.fromString(principal.name)
        return ApiResponse.success(adminUserService.changeUserStatus(userStatusChangeRequest, id, actorId))
    }

    @PatchMapping("/{id}/role")
    fun changeUserRole(
        @PathVariable id: UUID,
        @Valid @RequestBody userRoleChangeRequest: UserRoleChangeRequest,
        principal: Principal
    ): ApiResponse<UserDto> {
        val actorId = UUID.fromString(principal.name)
        return ApiResponse.success(adminUserService.changeUserRole(userRoleChangeRequest, id, actorId))
    }

    @PatchMapping("/{id}")
    fun updateUser(
        @PathVariable id: UUID,
        @Valid @RequestBody userUpdateRequest: UserUpdateRequest,
        principal: Principal
    ): ApiResponse<UserDto> {
        val actorId = UUID.fromString(principal.name)
        return ApiResponse.success(adminUserService.updateUser(userUpdateRequest, id, actorId))
    }
}
