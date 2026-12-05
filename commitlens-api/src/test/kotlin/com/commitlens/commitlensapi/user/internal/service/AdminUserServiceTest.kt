package com.commitlens.commitlensapi.user.internal.service

import com.commitlens.commitlensapi.core.exception.BadRequestException
import com.commitlens.commitlensapi.user.api.UserRole
import com.commitlens.commitlensapi.user.api.UserSessionInvalidatedEvent
import com.commitlens.commitlensapi.user.api.UserStatus
import com.commitlens.commitlensapi.user.internal.dto.UserPasswordResetRequest
import com.commitlens.commitlensapi.user.internal.dto.UserRoleChangeRequest
import com.commitlens.commitlensapi.user.internal.dto.UserStatusChangeRequest
import com.commitlens.commitlensapi.user.internal.dto.UserUpdateRequest
import com.commitlens.commitlensapi.user.internal.entity.User
import com.commitlens.commitlensapi.user.internal.repository.UserRepository
import io.mockk.clearAllMocks
import io.mockk.every
import io.mockk.just
import io.mockk.mockk
import io.mockk.runs
import io.mockk.verify
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import org.springframework.context.ApplicationEventPublisher
import org.springframework.security.crypto.password.PasswordEncoder
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class AdminUserServiceTest {

    private val userRepository: UserRepository = mockk()
    private val passwordEncoder: PasswordEncoder = mockk()
    private val eventPublisher: ApplicationEventPublisher = mockk()
    private val service = AdminUserService(userRepository, passwordEncoder, eventPublisher)

    private val actorId = UUID.randomUUID()
    private val targetId = UUID.randomUUID()

    @BeforeEach
    fun setUp() {
        clearAllMocks()
        every {
            userRepository.existsByIdAndRoleAndStatusAndDeletedFalse(
                id = actorId,
                role = UserRole.ADMIN,
                status = UserStatus.ACTIVE
            )
        } returns true
        every { eventPublisher.publishEvent(any<Any>()) } just runs
    }

    private fun sampleUser(
        id: UUID = targetId,
        email: String = "user@example.com",
        displayName: String = "Test User",
        passwordHash: String = "{bcrypt}hashed",
        role: UserRole = UserRole.MEMBER,
        status: UserStatus = UserStatus.ACTIVE,
        deleted: Boolean = false
    ) = User(
        id = id,
        email = email,
        displayName = displayName,
        passwordHash = passwordHash,
        role = role,
        status = status,
        deleted = deleted
    )

    @Nested
    inner class LastAdminProtection {

        @Test
        fun `rejects demoting the last active admin`() {
            val lastAdmin = sampleUser(id = targetId, role = UserRole.ADMIN, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns lastAdmin
            every {
                userRepository.findAllByRoleAndStatusAndDeletedFalseForUpdate(UserRole.ADMIN, UserStatus.ACTIVE)
            } returns listOf(lastAdmin)

            val ex = assertFailsWith<BadRequestException> {
                service.changeUserRole(UserRoleChangeRequest(UserRole.MEMBER), targetId, actorId)
            }

            assertTrue(ex.message.contains("last active admin", ignoreCase = true))
            assertEquals(UserRole.ADMIN, lastAdmin.role)
            verify(exactly = 0) { userRepository.save(any()) }
            verify(exactly = 0) { eventPublisher.publishEvent(any<Any>()) }
        }

        @Test
        fun `rejects disabling the last active admin`() {
            val lastAdmin = sampleUser(id = targetId, role = UserRole.ADMIN, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns lastAdmin
            every {
                userRepository.findAllByRoleAndStatusAndDeletedFalseForUpdate(UserRole.ADMIN, UserStatus.ACTIVE)
            } returns listOf(lastAdmin)

            val ex = assertFailsWith<BadRequestException> {
                service.changeUserStatus(UserStatusChangeRequest(UserStatus.DISABLED), targetId, actorId)
            }

            assertTrue(ex.message.contains("last active admin", ignoreCase = true))
            assertEquals(UserStatus.ACTIVE, lastAdmin.status)
            verify(exactly = 0) { userRepository.save(any()) }
            verify(exactly = 0) { eventPublisher.publishEvent(any<Any>()) }
        }

        @Test
        fun `rejects deleting the last active admin`() {
            val lastAdmin = sampleUser(id = targetId, role = UserRole.ADMIN, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns lastAdmin
            every {
                userRepository.findAllByRoleAndStatusAndDeletedFalseForUpdate(UserRole.ADMIN, UserStatus.ACTIVE)
            } returns listOf(lastAdmin)

            val ex = assertFailsWith<BadRequestException> {
                service.safeDeleteUser(targetId, actorId)
            }

            assertTrue(ex.message.contains("last active admin", ignoreCase = true))
            assertEquals(false, lastAdmin.deleted)
            verify(exactly = 0) { userRepository.save(any()) }
            verify(exactly = 0) { eventPublisher.publishEvent(any<Any>()) }
        }

        @Test
        fun `rejects resetting password of the last active admin`() {
            val lastAdmin = sampleUser(id = targetId, role = UserRole.ADMIN, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns lastAdmin
            every {
                userRepository.findAllByRoleAndStatusAndDeletedFalseForUpdate(UserRole.ADMIN, UserStatus.ACTIVE)
            } returns listOf(lastAdmin)

            val ex = assertFailsWith<BadRequestException> {
                service.resetUserPassword(UserPasswordResetRequest("TempPass123!"), targetId, actorId)
            }

            assertTrue(ex.message.contains("last active admin", ignoreCase = true))
            assertEquals(UserStatus.ACTIVE, lastAdmin.status)
            verify(exactly = 0) { userRepository.save(any()) }
            verify(exactly = 0) { eventPublisher.publishEvent(any<Any>()) }
        }

        @Test
        fun `allows demoting an active admin when another active admin exists`() {
            val targetAdmin = sampleUser(id = targetId, role = UserRole.ADMIN, status = UserStatus.ACTIVE)
            val otherAdmin = sampleUser(id = actorId, email = "admin2@example.com", role = UserRole.ADMIN, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns targetAdmin
            every {
                userRepository.findAllByRoleAndStatusAndDeletedFalseForUpdate(UserRole.ADMIN, UserStatus.ACTIVE)
            } returns listOf(otherAdmin, targetAdmin)
            every { userRepository.save(targetAdmin) } returns targetAdmin

            val result = service.changeUserRole(UserRoleChangeRequest(UserRole.MEMBER), targetId, actorId)

            assertEquals(UserRole.MEMBER, result.role)
            verify(exactly = 1) { userRepository.save(targetAdmin) }
            verify(exactly = 1) { eventPublisher.publishEvent(UserSessionInvalidatedEvent(targetId)) }
        }
    }

    @Nested
    inner class ImmediateSessionRevocation {

        @Test
        fun `invalidates sessions on role change`() {
            val member = sampleUser(id = targetId, role = UserRole.MEMBER, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns member
            every { userRepository.save(member) } returns member

            val result = service.changeUserRole(UserRoleChangeRequest(UserRole.VIEWER), targetId, actorId)

            assertEquals(UserRole.VIEWER, result.role)
            verify(exactly = 1) { eventPublisher.publishEvent(UserSessionInvalidatedEvent(targetId)) }
        }

        @Test
        fun `invalidates sessions when disabling user`() {
            val member = sampleUser(id = targetId, role = UserRole.MEMBER, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns member
            every { userRepository.save(member) } returns member

            val result = service.changeUserStatus(UserStatusChangeRequest(UserStatus.DISABLED), targetId, actorId)

            assertEquals(UserStatus.DISABLED, result.status)
            verify(exactly = 1) { eventPublisher.publishEvent(UserSessionInvalidatedEvent(targetId)) }
        }

        @Test
        fun `invalidates sessions on admin password reset`() {
            val member = sampleUser(id = targetId, role = UserRole.MEMBER, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns member
            every { passwordEncoder.encode("TempPass123!") } returns "{bcrypt}new-temp-hash"
            every { userRepository.save(member) } returns member

            val result = service.resetUserPassword(UserPasswordResetRequest("TempPass123!"), targetId, actorId)

            assertEquals(UserStatus.PENDING, result.status)
            assertEquals("{bcrypt}new-temp-hash", member.passwordHash)
            verify(exactly = 1) { eventPublisher.publishEvent(UserSessionInvalidatedEvent(targetId)) }
        }

        @Test
        fun `invalidates sessions on soft delete`() {
            val member = sampleUser(id = targetId, role = UserRole.MEMBER, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns member
            every { userRepository.save(member) } returns member

            service.safeDeleteUser(targetId, actorId)

            assertTrue(member.deleted)
            assertEquals(UserStatus.DISABLED, member.status)
            verify(exactly = 1) { eventPublisher.publishEvent(UserSessionInvalidatedEvent(targetId)) }
        }

        @Test
        fun `preserves sessions when updating only displayName`() {
            val member = sampleUser(id = targetId, displayName = "Old Name", role = UserRole.MEMBER, status = UserStatus.ACTIVE)
            every { userRepository.findByIdAndDeletedFalse(targetId) } returns member
            every { userRepository.save(member) } returns member

            val result = service.updateUser(
                UserUpdateRequest(email = null, displayName = "  New Name  "),
                targetId,
                actorId
            )

            assertEquals("New Name", result.displayName)
            verify(exactly = 1) { userRepository.save(member) }
            verify(exactly = 0) { eventPublisher.publishEvent(any<Any>()) }
        }
    }
}
