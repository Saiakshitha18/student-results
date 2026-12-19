package com.student.results.config;

import jakarta.servlet.DispatcherType;
import com.student.results.repository.UserRepository;
import com.student.results.security.JwtAuthenticationFilter;
import com.student.results.service.JwtService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public SecurityConfig(
            JwtService jwtService,
            UserRepository userRepository) {

        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(
                        jwtService, userRepository);

        http
            .csrf(csrf -> csrf.disable())

            .cors(cors -> cors.configurationSource(
                    corsConfigurationSource()))

            .sessionManagement(session ->
                    session.sessionCreationPolicy(
                            SessionCreationPolicy.STATELESS))

            .authorizeHttpRequests(auth -> auth

                .dispatcherTypeMatchers(DispatcherType.ERROR)
                .permitAll()

                .requestMatchers(HttpMethod.OPTIONS, "/**")
                .permitAll()

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/login")
                .permitAll()

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/students/roll/{rollNumber}",
                    "/api/profiles/roll/{rollNumber}",
                    "/api/fees/roll/{rollNumber}",
                    "/api/payments/roll/{rollNumber}",
                    "/api/attendance/roll/{rollNumber}",
                    "/api/attendance/summary/roll/{rollNumber}",
                    "/api/timetable/roll/{rollNumber}",
                    "/api/timetable/roll/{rollNumber}/day/{dayOfWeek}")
                .access((authentication, context) -> {

                    var currentUser = authentication.get();

                    if (currentUser == null ||
                            !currentUser.isAuthenticated()) {
                        return new AuthorizationDecision(false);
                    }

                    boolean isAdmin = currentUser
                            .getAuthorities()
                            .stream()
                            .anyMatch(authority ->
                                authority.getAuthority()
                                    .equals("ROLE_ADMIN"));

                    if (isAdmin) {
                        return new AuthorizationDecision(true);
                    }

                    boolean isStudent = currentUser
                            .getAuthorities()
                            .stream()
                            .anyMatch(authority ->
                                authority.getAuthority()
                                    .equals("ROLE_STUDENT"));

                    if (!isStudent) {
                        return new AuthorizationDecision(false);
                    }

                    String requestedRollNumber =
                            context.getVariables()
                                   .get("rollNumber");

                    boolean allowed = userRepository
                            .findByUsername(currentUser.getName())
                            .filter(user -> user.isEnabled())
                            .map(user ->
                                user.getRollNumber() != null &&
                                requestedRollNumber != null &&
                                user.getRollNumber().equals(
                                    requestedRollNumber))
                            .orElse(false);

                    return new AuthorizationDecision(allowed);
                })

                .requestMatchers("/api/**")
                .hasRole("ADMIN")

                .anyRequest()
                .denyAll()
            )

            .exceptionHandling(exception -> exception

                .authenticationEntryPoint(
                    (request, response, error) -> {
                        response.setStatus(401);
                        response.setContentType(
                                "application/json");
                        response.getWriter().write(
                            "{\"message\":\"Unauthorized\"}");
                    })

                .accessDeniedHandler(
                    (request, response, error) -> {
                        response.setStatus(403);
                        response.setContentType(
                                "application/json");
                        response.getWriter().write(
                            "{\"message\":\"Access denied\"}");
                    })
            )

            .formLogin(form -> form.disable())

            .httpBasic(basic -> basic.disable())

            .addFilterBefore(
                    jwtFilter,
                    UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration =
                new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of(
                    "http://localhost:5173",
                    "http://localhost:5174",
                    "http://localhost:5175"
                ));

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT",
                        "PATCH", "DELETE", "OPTIONS"));

        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type"));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**", configuration);

        return source;
    }
}