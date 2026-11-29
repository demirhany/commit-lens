package com.commitlens.commitlensapi.user.internal.listener

import com.commitlens.commitlensapi.auth.api.UserAuthenticatedEvent
import com.commitlens.commitlensapi.user.internal.repository.UserRepository
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.event.TransactionPhase
import org.springframework.transaction.event.TransactionalEventListener

@Component
class UserAuthenticatedListener(
    private val userRepository: UserRepository,
) {

    /**
     * Handles [UserAuthenticatedEvent] to update the user's last login timestamp
     * without triggering JPA auditing (`updatedAt`) on the entity.
     *
     * - `phase = AFTER_COMMIT`: When published within an active transaction (e.g., password
     * activation), waits until the transaction commits successfully before updating.
     * - `fallbackExecution = true`: When published outside an active transaction (e.g.,
     * standard login), executes the listener immediately instead of skipping it. (Does not
     *   run if an active transaction rolls back.)
     * - `propagation = REQUIRES_NEW`: Starts an independent transaction required to execute
     * the `@Modifying` update query cleanly in both transactional and non-transactional flows.
     */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    fun handleUserAuthenticatedEvent(event: UserAuthenticatedEvent) {
        userRepository.updateLastLoginAt(event.userId, event.loginAt)
    }
}
