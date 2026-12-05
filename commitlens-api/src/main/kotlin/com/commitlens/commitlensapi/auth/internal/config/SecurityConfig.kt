package com.commitlens.commitlensapi.auth.internal.config

import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter
import org.springframework.security.web.context.HttpSessionSecurityContextRepository
import org.springframework.security.web.context.SecurityContextRepository
import org.springframework.security.web.csrf.CookieCsrfTokenRepository
import org.springframework.security.web.csrf.CsrfToken
import org.springframework.security.web.csrf.CsrfTokenRepository
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler
import org.springframework.security.web.csrf.CsrfTokenRequestHandler
import org.springframework.security.web.csrf.XorCsrfTokenRequestAttributeHandler
import org.springframework.util.StringUtils
import org.springframework.web.cors.CorsConfiguration
import org.springframework.web.cors.CorsConfigurationSource
import org.springframework.web.cors.UrlBasedCorsConfigurationSource
import org.springframework.web.filter.OncePerRequestFilter
import org.springframework.web.servlet.HandlerExceptionResolver
import java.util.function.Supplier

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
class SecurityConfig(
    @Qualifier("handlerExceptionResolver")
    private val exceptionResolver: HandlerExceptionResolver,
    private val securityProperties: SecurityProperties
) {

    @Bean
    fun csrfTokenRepository(): CsrfTokenRepository = CookieCsrfTokenRepository.withHttpOnlyFalse()

    @Bean
    fun securityContextRepository(): SecurityContextRepository = HttpSessionSecurityContextRepository()

    @Bean
    fun securityFilterChain(
        http: HttpSecurity,
        securityContextRepository: SecurityContextRepository,
        csrfTokenRepository: CsrfTokenRepository
    ): SecurityFilterChain {
        http
            .csrf { csrf ->
                csrf
                    .csrfTokenRepository(csrfTokenRepository)
                    .csrfTokenRequestHandler(SpaCsrfTokenRequestHandler())
            }
            .requestCache { it.disable() }
            .addFilterAfter(CsrfCookieFilter(), BasicAuthenticationFilter::class.java)
            .cors { it.configurationSource(corsConfigurationSource()) }
            .formLogin { it.disable() }
            .httpBasic { it.disable() }
            .securityContext { it.securityContextRepository(securityContextRepository) }
            .sessionManagement {
                it.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                it.sessionFixation { sessionFixation -> sessionFixation.migrateSession() }
            }
            .exceptionHandling {
                it.authenticationEntryPoint { request, response, authException ->
                    exceptionResolver.resolveException(request, response, null, authException)
                }
                it.accessDeniedHandler { request, response, accessDeniedException ->
                    exceptionResolver.resolveException(request, response, null, accessDeniedException)
                }
            }
            .authorizeHttpRequests { auth ->
                auth
                    .requestMatchers(
                        "/api/auth/login",
                        "/api/auth/activate-password",
                        "/actuator/health"
                    ).permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                    .requestMatchers("/api/**").authenticated()
                    .anyRequest().denyAll()
            }
        return http.build()
    }

    @Bean
    fun corsConfigurationSource(): CorsConfigurationSource {
        val config = CorsConfiguration().apply {
            allowedOrigins = this@SecurityConfig.securityProperties.cors.allowedOrigins
            allowedMethods = this@SecurityConfig.securityProperties.cors.allowedMethods
            allowedHeaders = this@SecurityConfig.securityProperties.cors.allowedHeaders
            allowCredentials = this@SecurityConfig.securityProperties.cors.allowCredentials
        }
        return UrlBasedCorsConfigurationSource().apply {
            registerCorsConfiguration("/**", config)
        }
    }

    private class SpaCsrfTokenRequestHandler : CsrfTokenRequestAttributeHandler() {
        private val delegate: CsrfTokenRequestHandler = XorCsrfTokenRequestAttributeHandler()

        override fun handle(request: HttpServletRequest, response: HttpServletResponse, csrfToken: Supplier<CsrfToken>) {
            delegate.handle(request, response, csrfToken)
        }

        override fun resolveCsrfTokenValue(request: HttpServletRequest, csrfToken: CsrfToken): String? {
            return if (StringUtils.hasText(request.getHeader(csrfToken.headerName))) {
                super.resolveCsrfTokenValue(request, csrfToken)
            } else {
                delegate.resolveCsrfTokenValue(request, csrfToken)
            }
        }
    }

    private class CsrfCookieFilter : OncePerRequestFilter() {
        override fun doFilterInternal(
            request: HttpServletRequest,
            response: HttpServletResponse,
            filterChain: FilterChain
        ) {
            val csrfToken = request.getAttribute(CsrfToken::class.java.name) as? CsrfToken
            csrfToken?.token
            filterChain.doFilter(request, response)
        }
    }
}
