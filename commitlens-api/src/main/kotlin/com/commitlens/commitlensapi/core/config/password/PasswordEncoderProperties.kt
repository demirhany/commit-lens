package com.commitlens.commitlensapi.core.config.password

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties(prefix = "password.encoder")
class PasswordEncoderProperties (
    val type: String = "bcrypt",
    val bcrypt: BcryptProperties = BcryptProperties(),
    val argon2: Argon2Properties = Argon2Properties()
) {
    data class BcryptProperties(
        val strength: Int = 12
    ) {
        init {
            require(strength in 4..31) { "BCrypt strength must be between 4 and 31" }
        }
    }

    data class Argon2Properties(
        val saltLength: Int = 16,
        val hashLength: Int = 32,
        val parallelism: Int = 1,
        val memory: Int = 16384, // memory cost in KB (16 * 1024 bytes = 16 MB)
        val iterations: Int = 2
    ) {
        init {
            require(saltLength >= 8) { "Argon2 saltLength must be at least 8 bytes, got: $saltLength" }
            require(hashLength >= 4) { "Argon2 hashLength must be at least 4 bytes, got: $hashLength" }
            require(parallelism >= 1) { "Argon2 parallelism must be at least 1, got: $parallelism" }
            require(memory >= 8 * parallelism) {
                "Argon2 memory ($memory KB) must be at least 8 * parallelism (${8 * parallelism} KB)"
            }
            require(iterations >= 1) { "Argon2 iterations must be at least 1, got: $iterations" }
        }
    }
}
