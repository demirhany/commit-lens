package com.commitlens.commitlensapi.core.config.password

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.security.crypto.password.DelegatingPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder

@Configuration
class PasswordEncoderConfig (
    private val properties: PasswordEncoderProperties
) {

    @Bean
    fun passwordEncoder(): PasswordEncoder {
        val defaultId = properties.type.trim().lowercase()
        val encoders = mapOf<String, PasswordEncoder>(
            "bcrypt" to BCryptPasswordEncoder(properties.bcrypt.strength),
            "argon2" to Argon2PasswordEncoder(
                properties.argon2.saltLength,
                properties.argon2.hashLength,
                properties.argon2.parallelism,
                properties.argon2.memory,
                properties.argon2.iterations
            )
        )

        require(defaultId in encoders) {
            "Unsupported password encoder '${properties.type}'. Allowed values: ${encoders.keys}"
        }

        return DelegatingPasswordEncoder(defaultId, encoders)
    }
}
