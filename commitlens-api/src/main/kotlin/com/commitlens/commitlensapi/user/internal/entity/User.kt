package com.commitlens.commitlensapi.user.internal.entity

import com.commitlens.commitlensapi.core.exception.BadRequestException
import com.commitlens.commitlensapi.core.model.base.BaseEntity
import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import jakarta.persistence.*
import java.time.Instant
import java.util.*

/**
 * Represents a user in the system.
 *
 * @property id The unique identifier of the user.
 * @property email The email address of the user.
 * @property displayName The display name of the user.
 * @property passwordHash The hashed password of the user.
 * @property role The role of the user (e.g., ADMIN, MEMBER, VIEWER).
 * @property status The status of the user (e.g., ACTIVE, PENDING, DISABLED).
 * @property lastLoginAt The timestamp of the user's last login.
 * @property deleted Indicates whether the user is soft-deleted.
 */

@Entity
@Table(name = "users")
class User(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @Column(length = 255, nullable = false, unique = true)
    var email: String,

    @Column(length = 255, nullable = false)
    var displayName: String,

    @Column(nullable = false)
    var passwordHash: String,

    @Column(nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    var role: UserRole,

    @Column(nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    var status: UserStatus,

    @Column(name = "last_login_at")
    var lastLoginAt: Instant? = null,

    @Column(nullable = false)
    var deleted: Boolean = false,
) : BaseEntity() {

    // Checks if the user is an active admin.
    fun isActiveAdmin(): Boolean = role == UserRole.ADMIN && status == UserStatus.ACTIVE && !deleted

    fun softDelete() {
        this.deleted = true
        this.status = UserStatus.DISABLED
    }

    fun resetPassword(encodedPassword: String) {
        // Resetting password is only allowed for ACTIVE or PENDING users, not for DISABLED users.
        if (status == UserStatus.DISABLED) {
            throw BadRequestException("Cannot reset password for a disabled user")
        }
        this.passwordHash = encodedPassword
        this.status = UserStatus.PENDING
    }

    fun changeStatus(newStatus: UserStatus) {
        // PENDING only occurs when a user is created and has not yet set their password,
        // not allowed changing to PENDING after creation.
        if (newStatus == UserStatus.PENDING) {
            throw BadRequestException("Cannot change status to PENDING")
        }
        if (this.status == newStatus) {
            throw BadRequestException("User already has the status $newStatus")
        }
        this.status = newStatus
    }

    fun changeRole(newRole: UserRole) {
        if (this.role == newRole) {
            throw BadRequestException("User already has the role $newRole")
        }
        this.role = newRole
    }
}
