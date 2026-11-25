package com.commitlens.commitlensapi.user.api

import java.util.UUID

// This event is published when a user's session is invalidated, either due to logout or session expiration.
data class UserSessionInvalidatedEvent(
    val userId: UUID
)
