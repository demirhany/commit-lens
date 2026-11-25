package com.commitlens.commitlensapi.user.internal.service

import com.commitlens.commitlensapi.core.exception.ForbiddenException
import com.commitlens.commitlensapi.core.exception.ResourceNotFoundException
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.internal.entity.User
import com.commitlens.commitlensapi.user.internal.repository.UserRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class UserService(
    private val userRepository: UserRepository,
) {

    @Transactional
    fun getActiveUserById(id: UUID): UserDto {
        val user = userRepository.findByIdAndDeletedFalse(id)
            ?: throw ResourceNotFoundException("User not found")

        if (user.status != UserStatus.ACTIVE) {
            throw ForbiddenException("Access denied")
        }

        return user.toDto()
    }

    private fun User.toDto(): UserDto {
        return UserDto(
            id = requireNotNull(this.id) { "Persisted User entity must have an id" },
            email = this.email,
            displayName = this.displayName,
            role = this.role,
            status = this.status,
            lastLoginAt = this.lastLoginAt
        )
    }
}
