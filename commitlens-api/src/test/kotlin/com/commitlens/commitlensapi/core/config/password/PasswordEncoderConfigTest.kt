package com.commitlens.commitlensapi.core.config.password

import org.junit.jupiter.api.Test
import org.springframework.security.crypto.password.DelegatingPasswordEncoder
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class PasswordEncoderConfigTest {

    @Test
    fun `encodes and verifies passwords with bcrypt as default delegating encoder`() {
        val properties = PasswordEncoderProperties(
            type = "bcrypt",
            bcrypt = PasswordEncoderProperties.BcryptProperties(strength = 4)
        )
        val encoder = PasswordEncoderConfig(properties).passwordEncoder()

        assertIs<DelegatingPasswordEncoder>(encoder)
        val encoded = assertNotNull(encoder.encode("SuperSecret123!"))
        assertTrue(encoded.startsWith("{bcrypt}"))
        assertTrue(encoder.matches("SuperSecret123!", encoded))
        assertFalse(encoder.matches("WrongPassword123!", encoded))
    }

    @Test
    fun `encodes and verifies passwords with argon2 and supports cross-algorithm verification`() {
        val bcryptEncoder = PasswordEncoderConfig(
            PasswordEncoderProperties(
                type = "bcrypt",
                bcrypt = PasswordEncoderProperties.BcryptProperties(strength = 4)
            )
        ).passwordEncoder()

        val argon2Encoder = PasswordEncoderConfig(
            PasswordEncoderProperties(
                type = "argon2",
                bcrypt = PasswordEncoderProperties.BcryptProperties(strength = 4),
                argon2 = PasswordEncoderProperties.Argon2Properties(
                    saltLength = 16,
                    hashLength = 32,
                    parallelism = 1,
                    memory = 1024,
                    iterations = 1
                )
            )
        ).passwordEncoder()

        val bcryptHash = assertNotNull(bcryptEncoder.encode("LegacyPass123!"))
        val argon2Hash = assertNotNull(argon2Encoder.encode("ModernPass123!"))

        assertTrue(argon2Hash.startsWith("{argon2}"))
        assertTrue(argon2Encoder.matches("ModernPass123!", argon2Hash))
        assertFalse(argon2Encoder.matches("WrongPass123!", argon2Hash))

        // DelegatingPasswordEncoder verifies hashes encoded with the other registered algorithm
        assertTrue(argon2Encoder.matches("LegacyPass123!", bcryptHash))
        assertTrue(bcryptEncoder.matches("ModernPass123!", argon2Hash))
    }

    @Test
    fun `throws IllegalArgumentException for unsupported encoder type`() {
        val properties = PasswordEncoderProperties(type = "md5")

        assertFailsWith<IllegalArgumentException> {
            PasswordEncoderConfig(properties).passwordEncoder()
        }
    }
}
