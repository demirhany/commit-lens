package com.commitlens.commitlensapi.user.internal.entity

import com.commitlens.commitlensapi.core.model.base.BaseEntity
import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant
import java.util.UUID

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
) : BaseEntity()
