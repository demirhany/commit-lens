package com.commitlens.commitlensapi.user.internal.config

import com.commitlens.commitlensapi.core.util.logger
import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.internal.entity.User
import com.commitlens.commitlensapi.user.internal.repository.UserRepository
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Transactional


/**
 * This class is responsible for bootstrapping an admin user at application startup.
 * It checks if the admin user already exists and creates one if it doesn't.
 * The email and password for the admin user are provided via configuration properties.
 */
@Component
class AdminBootstrapRunner(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
    private val properties: AdminBootstrapProperties
) : ApplicationRunner {

    private val log = logger()

    @Transactional
    override fun run(args: ApplicationArguments) {
        val email = properties.email
        val password = properties.password

        if (email.isNullOrBlank() || password.isNullOrBlank()) {
            if (!email.isNullOrBlank() || !password.isNullOrBlank()) {
                log.warn("Admin bootstrap skipped: both email and password must be provided.")
            }
            return
        }

        if (userRepository.existsByEmail(email.trim().lowercase())) {
            log.warn("Admin bootstrap skipped: user with email already exists.")
            return
        }

        val admin = User(
            email = email.trim().lowercase(),
            displayName = properties.displayName.trim(),
            passwordHash = checkNotNull(passwordEncoder.encode(password)) {
                "Password encoding failed"
            },
            role = UserRole.ADMIN,
            status = UserStatus.ACTIVE
        )

        userRepository.save(admin)
        log.info("Admin bootstrap completed successfully.")
    }
}