package com.commitlens.commitlensapi.auth.internal.security

import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.api.dto.UserDto
import org.springframework.security.core.GrantedAuthority
import org.springframework.security.core.authority.SimpleGrantedAuthority
import java.io.Serializable
import java.security.Principal
import java.util.UUID

data class UserPrincipal(
    val id: UUID,
    val email: String,
    val displayName: String,
    val role: UserRole,
    val status: UserStatus,
) : Principal, Serializable {
    override fun getName(): String = id.toString()
    fun authorities(): List<GrantedAuthority> = listOf(SimpleGrantedAuthority("ROLE_${role.name}"))
    companion object {
        fun from(user: UserDto) = UserPrincipal(
            id = user.id,
            email = user.email,
            displayName = user.displayName,
            role = user.role,
            status = user.status
        )
    }
}
