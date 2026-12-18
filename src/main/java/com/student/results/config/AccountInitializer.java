package com.student.results.config;

import com.student.results.entity.User;
import com.student.results.repository.UserRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@Profile("local-setup")
public class AccountInitializer {

    @Bean
    public CommandLineRunner initializeAccounts(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {

            createAccount(
                    userRepository,
                    passwordEncoder,
                    "admin",
                    System.getenv("ADMIN_PASSWORD"),
                    "admin@studenthub.example",
                    "Administrator",
                    "ADMIN",
                    null
            );

            createAccount(
                    userRepository,
                    passwordEncoder,
                    "stu002",
                    System.getenv("STUDENT_PASSWORD"),
                    "priya@studenthub.example",
                    "Priya Sharma",
                    "STUDENT",
                    "STU002"
            );
        };
    }

    private void createAccount(
            UserRepository repository,
            PasswordEncoder encoder,
            String username,
            String password,
            String email,
            String fullName,
            String role,
            String rollNumber) {

        if (repository.existsByUsername(username)) {
            return;
        }

        if (password == null || password.length() < 12
                || password.getBytes(
                    java.nio.charset.StandardCharsets.UTF_8
                ).length > 72) {

            throw new IllegalStateException(
                    "Set a valid password for " + username);
        }

        User user = new User();

        user.setUsername(username);
        user.setPassword(encoder.encode(password));
        user.setEmail(email);
        user.setFullName(fullName);
        user.setRole(role);
        user.setRollNumber(rollNumber);
        user.setEnabled(true);

        repository.save(user);

        System.out.println(
                "Account created successfully: " + username);
    }
}