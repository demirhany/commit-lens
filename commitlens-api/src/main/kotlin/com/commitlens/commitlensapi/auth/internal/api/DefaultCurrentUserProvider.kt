package com.commitlens.commitlensapi.auth.internal.api

import com.commitlens.commitlensapi.auth.api.AuthenticatedUser
import com.commitlens.commitlensapi.auth.api.CurrentUserProvider
import com.commitlens.commitlensapi.auth.internal.security.UserPrincipal
import com.commitlens.commitlensapi.core.exception.UnauthorizedException
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.stereotype.Component

@Component
class DefaultCurrentUserProvider: CurrentUserProvider {
    override fun getCurrentUser(): AuthenticatedUser {
       val principal = SecurityContextHolder.getContext().authentication?.principal as? UserPrincipal
           ?: throw UnauthorizedException("Authentication required")

        return AuthenticatedUser(
            id = principal.id,
            email = principal.email,
            displayName = principal.displayName,
            role = principal.role,
        )
    }
}
