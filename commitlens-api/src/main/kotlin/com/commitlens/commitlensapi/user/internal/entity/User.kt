package com.commitlens.commitlensapi.user.internal.entity

import com.commitlens.commitlensapi.core.model.base.BaseEntity
import jakarta.persistence.Column
import jakarta.persistence.Entity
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
    var role: String,

    @Column(nullable = false)
    var status: String,

    @Column(name = "last_login_at")
    var lastLoginAt: Instant? = null,
) : BaseEntity()
