package com.commitlens.commitlensapi.auth.internal.dto

data class LoginRequest(
    val email: String,
    val password: String
)
