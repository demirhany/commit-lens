package com.commitlens.commitlensapi.auth.api

import java.time.Instant
import java.util.UUID

data class UserAuthenticatedEvent(
    val userId: UUID,
    val loginAt: Instant = Instant.now()
)
