package com.commitlens.commitlensapi.auth.api

interface CurrentUserProvider {
    fun getCurrentUser(): AuthenticatedUser
}
