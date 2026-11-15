package com.commitlens.commitlensapi.user.internal.entity

import com.commitlens.commitlensapi.core.model.base.BaseEntity
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.MapsId
import jakarta.persistence.OneToOne
import jakarta.persistence.Table
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "local_credentials")
class LocalCredential(
    @Id
    @Column(name = "user_id")
    var userId: UUID? = null,

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    var user: User,

    @Column(name = "password_hash", length = 255, nullable = false)
    var passwordHash: String,

    @Column(name = "failed_attempts", nullable = false)
    var failedAttempts: Int = 0,

    @Column(name = "locked_until")
    var lockedUntil: Instant? = null,

    @Column(name = "password_updated_at", nullable = false)
    var passwordUpdatedAt: Instant = Instant.now(),
) : BaseEntity()
