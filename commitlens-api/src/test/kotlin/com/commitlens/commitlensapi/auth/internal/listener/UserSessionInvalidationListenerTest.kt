package com.commitlens.commitlensapi.auth.internal.listener

import com.commitlens.commitlensapi.user.api.UserSessionInvalidatedEvent
import io.mockk.clearAllMocks
import io.mockk.every
import io.mockk.just
import io.mockk.mockk
import io.mockk.runs
import io.mockk.verify
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.session.FindByIndexNameSessionRepository
import org.springframework.session.Session
import java.util.UUID

class UserSessionInvalidationListenerTest {

    private val sessionRepository: FindByIndexNameSessionRepository<Session> = mockk()
    private val listener = UserSessionInvalidationListener(sessionRepository)

    @BeforeEach
    fun setUp() = clearAllMocks()

    @Test
    fun `deletes all active sessions for invalidated user`() {
        val userId = UUID.randomUUID()
        val session1 = mockk<Session>()
        val session2 = mockk<Session>()
        every { sessionRepository.findByPrincipalName(userId.toString()) } returns mapOf(
            "session-1" to session1,
            "session-2" to session2
        )
        every { sessionRepository.deleteById(any()) } just runs

        listener.handleUserSessionInvalidated(UserSessionInvalidatedEvent(userId))

        verify(exactly = 1) { sessionRepository.findByPrincipalName(userId.toString()) }
        verify(exactly = 1) { sessionRepository.deleteById("session-1") }
        verify(exactly = 1) { sessionRepository.deleteById("session-2") }
    }

    @Test
    fun `does nothing when user has no active sessions`() {
        val userId = UUID.randomUUID()
        every { sessionRepository.findByPrincipalName(userId.toString()) } returns emptyMap()

        listener.handleUserSessionInvalidated(UserSessionInvalidatedEvent(userId))

        verify(exactly = 1) { sessionRepository.findByPrincipalName(userId.toString()) }
        verify(exactly = 0) { sessionRepository.deleteById(any()) }
    }
}
