package com.student.results.service;

import com.student.results.entity.User;
import com.student.results.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User registerStudent(
            String username,
            String password,
            String email,
            String fullName,
            String rollNumber) {

        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException(
                    "Username already exists.");
        }

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "Email already exists.");
        }

        if (userRepository.existsByRollNumber(rollNumber)) {
            throw new IllegalArgumentException(
                    "Student account already exists.");
        }

        if (password == null || password.length() < 8
                || password.getBytes(
                    java.nio.charset.StandardCharsets.UTF_8
                ).length > 72) {

            throw new IllegalArgumentException(
                    "Invalid password length.");
        }

        User user = new User();

        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setEmail(email);
        user.setFullName(fullName);
        user.setRollNumber(rollNumber);
        user.setRole("STUDENT");
        user.setEnabled(true);

        return userRepository.save(user);
    }

    public User authenticate(
            String username,
            String password) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Invalid username or password."));

        if (!user.isEnabled() ||
                password == null ||
                !passwordEncoder.matches(
                        password, user.getPassword())) {

            throw new IllegalArgumentException(
                    "Invalid username or password.");
        }

        return user;
    }
}