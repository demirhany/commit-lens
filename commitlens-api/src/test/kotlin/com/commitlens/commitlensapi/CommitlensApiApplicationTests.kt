package com.commitlens.commitlensapi

import org.junit.jupiter.api.Test
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.session.FindByIndexNameSessionRepository
import org.springframework.session.Session
import org.springframework.test.context.bean.override.mockito.MockitoBean

@SpringBootTest
class CommitlensApiApplicationTests {

    @MockitoBean
    lateinit var sessionRepository: FindByIndexNameSessionRepository<Session>

    @Test
    fun contextLoads() {
    }

}
