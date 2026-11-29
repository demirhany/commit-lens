package com.commitlens.commitlensapi.user.internal.repository

import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.internal.entity.User
import jakarta.persistence.LockModeType
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Lock
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.time.Instant
import java.util.UUID

@Repository
interface UserRepository : JpaRepository<User, UUID> {
    fun findByIdAndDeletedFalse(id: UUID): User?
    fun findByEmailAndDeletedFalse(email: String): User?
    fun existsByEmail(email: String): Boolean
    fun findAllByDeletedFalse(): List<User>
    fun existsByIdAndRoleAndStatusAndDeletedFalse(
        id: UUID,
        role: UserRole,
        status: UserStatus
    ): Boolean

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
        """
    SELECT u FROM User u
    WHERE u.role = :role
      AND u.status = :status
      AND u.deleted = false
    ORDER BY u.id ASC
    """
    )
    fun findAllByRoleAndStatusAndDeletedFalseForUpdate(
        @Param("role") role: UserRole,
        @Param("status") status: UserStatus
    ): List<User>

    // Updates the last login timestamp for a user without updating "updatedAt" field from BaseEntity
    @Modifying
    @Query("UPDATE User u SET u.lastLoginAt = :lastLoginAt WHERE u.id = :id")
    fun updateLastLoginAt(id: UUID, lastLoginAt: Instant)
}
