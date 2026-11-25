package com.commitlens.commitlensapi.auth.internal.config

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties(prefix = "security")
class SecurityProperties(
    val cors: CorsProperties = CorsProperties()
) {
    data class CorsProperties(
        val allowedOrigins: List<String> = listOf(),
        val allowedMethods: List<String> = listOf("GET", "POST", "PUT", "DELETE","PATCH", "OPTIONS"),
        val allowedHeaders: List<String> = listOf("Content-Type", "X-XSRF-TOKEN", "Authorization"),
        val allowCredentials: Boolean = true
    )
}
