package com.commitlens.commitlensapi.user.internal.config

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties(prefix = "admin.bootstrap")
data class AdminBootstrapProperties(
    val email: String? = null,
    val password: String? = null,
    val displayName: String = "System Admin",
)
