package com.commitlens.commitlensapi.user.internal.service

import com.commitlens.commitlensapi.core.exception.BadRequestException
import com.commitlens.commitlensapi.core.exception.ForbiddenException
import com.commitlens.commitlensapi.core.exception.ResourceNotFoundException
import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserSessionInvalidatedEvent
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.internal.dto.*
import com.commitlens.commitlensapi.user.internal.entity.User
import com.commitlens.commitlensapi.user.internal.repository.UserRepository
import org.springframework.context.ApplicationEventPublisher
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.*

/**
 * Service class for managing users with administrative privileges.
 *
 * This service provides methods for creating, updating, deleting, and managing users,
 * including role and status changes. It ensures that only active administrators can perform
 * these operations and enforces constraints to prevent the system from being left without
 * at least one active administrator.
 */
@Service
class AdminUserService(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
    private val eventPublisher: ApplicationEventPublisher
) {

    @Transactional(readOnly = true)
    fun getAllUsers(): List<UserDto> {
        return userRepository.findAllByDeletedFalse().map { it.toDto() }
    }

    // Creates a new user with the provided details,
    // ensuring that the acting admin is active and that the email is unique.
    @Transactional
    fun createUser(request: UserCreateRequest, actorId: UUID): UserDto {
        requireActiveAdmin(actorId)

        val normalizedEmail = normalizeEmail(request.email)
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw BadRequestException("Email $normalizedEmail is already in use")
        }

        val user = User(
            email = normalizedEmail,
            displayName = request.displayName.trim(),
            passwordHash = encodePassword(request.password),
            role = request.role,
            status = request.status
        )
        return userRepository.save(user).toDto()
    }

    // Safely deletes a user, ensuring that the acting admin cannot delete their own account
    // and that the system retains at least one active admin.
    @Transactional
    fun safeDeleteUser(id: UUID, actorId: UUID) {
        if (id == actorId) throw BadRequestException("You cannot delete your own account")
        requireActiveAdmin(actorId)

        val user = userRepository.findByIdAndDeletedFalse(id) ?: throw ResourceNotFoundException("Resource not found")
        if (user.isActiveAdmin()) ensureNotLastActiveAdmin()

        user.softDelete()
        userRepository.save(user)

        eventPublisher.publishEvent(UserSessionInvalidatedEvent(id))
    }

    // Resets the password of a user, ensuring that the acting admin cannot reset their own password
    // and that the system retains at least one active admin. (Because of the PENDING status)
    @Transactional
    fun resetUserPassword(request: UserPasswordResetRequest, id: UUID, actorId: UUID): UserDto {
        if (id == actorId) throw BadRequestException("Use the change-password endpoint to update your own password")
        requireActiveAdmin(actorId)

        val user = userRepository.findByIdAndDeletedFalse(id) ?: throw ResourceNotFoundException("Resource not found")
        if (user.isActiveAdmin()) ensureNotLastActiveAdmin()

        user.resetPassword(encodePassword(request.newPassword))
        val saved = userRepository.save(user)

        eventPublisher.publishEvent(UserSessionInvalidatedEvent(id))
        return saved.toDto()
    }

    // Changes the status of a user, ensuring that the acting admin cannot change their own status
    // and that the system retains at least one active admin.
    @Transactional
    fun changeUserStatus(request: UserStatusChangeRequest, id: UUID, actorId: UUID): UserDto {
        if (id == actorId) throw BadRequestException("You cannot change your own status")
        requireActiveAdmin(actorId)

        val user = userRepository.findByIdAndDeletedFalse(id) ?: throw ResourceNotFoundException("Resource not found")
        if (user.isActiveAdmin() && request.newStatus != UserStatus.ACTIVE) ensureNotLastActiveAdmin()

        user.changeStatus(request.newStatus)
        val saved = userRepository.save(user)

        if (request.newStatus == UserStatus.DISABLED) eventPublisher.publishEvent(UserSessionInvalidatedEvent(id))

        return saved.toDto()
    }

    // Changes the role of a user, ensuring that the acting admin cannot change their own role
    // and that the system will not be left without at least one active admin.
    @Transactional
    fun changeUserRole(request: UserRoleChangeRequest, id: UUID, actorId: UUID): UserDto {
        if (id == actorId) throw BadRequestException("You cannot change your own role")
        requireActiveAdmin(actorId)

        val user = userRepository.findByIdAndDeletedFalse(id) ?: throw ResourceNotFoundException("Resource not found")
        if (user.isActiveAdmin() && request.newRole != UserRole.ADMIN) ensureNotLastActiveAdmin()

        user.changeRole(request.newRole)
        val saved = userRepository.save(user)

        eventPublisher.publishEvent(UserSessionInvalidatedEvent(id))
        return saved.toDto()
    }


    // Updates a user's email and/or display name. At least one field must be provided for update.
    @Transactional
    fun updateUser(updateRequest: UserUpdateRequest, id: UUID, actorId: UUID): UserDto {
        requireActiveAdmin(actorId)

        val user = userRepository.findByIdAndDeletedFalse(id) ?: throw ResourceNotFoundException("Resource not found")

        // Validation: Ensure that at least one field (email or display name) is provided for update.
        if (updateRequest.email == null && updateRequest.displayName == null) {
            throw BadRequestException("At least one field (email or display name) must be provided for update")
        }

        // Update email if provided, ensuring it is normalized, not blank, and unique.
        if (updateRequest.email != null) {
            val normalizedEmail = normalizeEmail(updateRequest.email)
            if (normalizedEmail.isBlank()) {
                throw BadRequestException("Email cannot be blank")
            }
            if (normalizedEmail != user.email && userRepository.existsByEmail(normalizedEmail)) {
                throw BadRequestException("Email $normalizedEmail is already in use")
            }
            user.email = normalizedEmail
        }

        // Update display name if provided, ensuring it is not blank after trimming.
        if (updateRequest.displayName != null) {
            val trimmedDisplayName = updateRequest.displayName.trim()
            if (trimmedDisplayName.isBlank()) {
                throw BadRequestException("Display name cannot be blank")
            }
            user.displayName = trimmedDisplayName
        }

        return userRepository.save(user).toDto()
    }

    // Converts a User entity to a UserDto.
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

    // Normalizes the email by trimming whitespace and converting it to lowercase.
    private fun normalizeEmail(email: String): String = email.trim().lowercase()

    // Encodes the raw password using the configured PasswordEncoder and ensures that the result is not null.
    private fun encodePassword(rawPassword: String): String =
        checkNotNull(passwordEncoder.encode(rawPassword)) { "Password encoding failed" }

    /**
     * Verifies against the live database state that the acting user is still an `ACTIVE` `ADMIN`.
     *
     * **Why this exists:** Spring Security's `@PreAuthorize("hasRole('ADMIN')")` evaluates the role snapshot
     * cached inside the Redis session's `UserPrincipal` at login time. If an admin was recently demoted or
     * disabled by another admin, this check closes any stale-session window before executing privileged mutations.
     */
    private fun requireActiveAdmin(actorId: UUID) {
        val isActiveAdmin = userRepository.existsByIdAndRoleAndStatusAndDeletedFalse(
            id = actorId, role = UserRole.ADMIN, status = UserStatus.ACTIVE
        )
        if (!isActiveAdmin) {
            throw ForbiddenException("Access denied")
        }
    }

    /**
     * Ensures the system will not be left without at least one `ACTIVE` `ADMIN` after a deletion,
     * status change, or role demotion.
     *
     * **Why this exists:** While self-modification checks (`id == actorId`) prevent a single admin from locking
     * themselves out sequentially, concurrent requests between two admins could still reduce the active admin
     * count to zero without row-level locking.
     */
    private fun ensureNotLastActiveAdmin() {
        val activeAdmins = userRepository.findAllByRoleAndStatusAndDeletedFalseForUpdate(
            role = UserRole.ADMIN, status = UserStatus.ACTIVE
        )
        if (activeAdmins.size <= 1) {
            throw BadRequestException("Cannot remove or deactivate the last active admin")
        }
    }
}
