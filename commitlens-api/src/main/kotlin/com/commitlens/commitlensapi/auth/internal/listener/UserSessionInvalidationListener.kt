package com.commitlens.commitlensapi.auth.internal.listener

import com.commitlens.commitlensapi.core.util.logger
import com.commitlens.commitlensapi.user.api.UserSessionInvalidatedEvent
import org.springframework.session.FindByIndexNameSessionRepository
import org.springframework.session.Session
import org.springframework.stereotype.Component
import org.springframework.transaction.event.TransactionPhase
import org.springframework.transaction.event.TransactionalEventListener

@Component
class UserSessionInvalidationListener(
    private val sessionRepository: FindByIndexNameSessionRepository<out Session>
) {
    private val log = logger()

    // This method listens for UserSessionInvalidatedEvent and invalidates all sessions
    // associated with the userId provided in the event.
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    fun handleUserSessionInvalidated(event: UserSessionInvalidatedEvent) {
        val sessions = sessionRepository.findByPrincipalName(event.userId.toString())
        if (sessions.isEmpty()) return

        sessions.keys.forEach { sessionKey ->
            sessionRepository.deleteById(sessionKey)
        }
        log.info("Invalidated sessions for userId: ${event.userId}")
    }
}
