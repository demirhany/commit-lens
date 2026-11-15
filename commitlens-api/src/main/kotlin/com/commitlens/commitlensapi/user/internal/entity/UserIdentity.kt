package com.commitlens.commitlensapi.user.internal.entity

import com.commitlens.commitlensapi.core.model.base.BaseEntity
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import java.util.UUID

@Entity
@Table(
    name = "user_identities",
    uniqueConstraints = [
        UniqueConstraint(name = "uq_user_identities_issuer_subject", columnNames = ["issuer", "subject"])
    ]
)
class UserIdentity(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    var user: User,

    @Column(name = "provider_type", length = 20, nullable = false)
    var providerType: String,

    @Column(length = 512, nullable = false)
    var issuer: String,

    @Column(length = 255, nullable = false)
    var subject: String,

    @Column(name = "email_verified", nullable = false)
    var emailVerified: Boolean,
) : BaseEntity()
