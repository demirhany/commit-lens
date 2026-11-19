package com.commitlens.commitlensapi.user.api

import com.commitlens.commitlensapi.user.api.dto.UserDto
import com.commitlens.commitlensapi.user.api.dto.UserLocalCredentialsDto
import com.commitlens.commitlensapi.user.api.dto.UserNewPasswordActivationDto
import java.util.UUID

interface UserApi {
    fun findById(id: UUID): UserDto?
    fun findByEmail(email: String): UserDto?

    // TODO: Update lastLoginAt when credentials are verified. Later add event listener which listens events from auth
    //  module when auth module opened a session then update lastLoginAt in user module.
    fun verifyLocalCredentials(credentials: UserLocalCredentialsDto): UserDto?

    fun activateWithNewPassword(credentials: UserNewPasswordActivationDto): UserDto?
}
