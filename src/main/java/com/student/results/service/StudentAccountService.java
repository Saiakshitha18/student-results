package com.student.results.service;

import com.student.results.dto.CreateStudentAccountRequest;
import com.student.results.dto.ResetPasswordRequest;
import com.student.results.dto.UpdateAccountStatusRequest;
import com.student.results.entity.StudentResult;
import com.student.results.entity.User;
import com.student.results.repository.StudentResultRepository;
import com.student.results.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.List;
import java.util.LinkedHashMap;
@Service
public class StudentAccountService {

    private final UserRepository userRepository;
    private final StudentResultRepository studentResultRepository;
    private final PasswordEncoder passwordEncoder;

    public StudentAccountService(
            UserRepository userRepository,
            StudentResultRepository studentResultRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.studentResultRepository = studentResultRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Map<String, Object> createStudentAccount(
            CreateStudentAccountRequest request) {

        // 1. Validate required fields
        if (request == null ||
                request.getRollNumber() == null ||
                request.getUsername() == null ||
                request.getPassword() == null ||
                request.getEmail() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "All fields are required");
        }

        String rollNumber = request.getRollNumber().trim();

        String username = request.getUsername()
                .trim().toLowerCase(Locale.ROOT);

        String email = request.getEmail()
                .trim().toLowerCase(Locale.ROOT);

        String password = request.getPassword();

        // 2. Validate username
        if (!username.matches("[a-z0-9._-]{3,100}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid username");
        }

        // 3. Validate password
        if (password.isBlank() ||
                password.length() < 8 ||
                password.getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters and not exceed 72 bytes");
        }

        // 4. Validate email
        if (email.length() > 150 ||
                !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid email address");
        }

        // 5. Validate roll number
        if (rollNumber.isBlank() || rollNumber.length() > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid roll number");
        }

        // 6. Check whether student exists
        StudentResult student = studentResultRepository
                .getStudentByRollNumber(rollNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student not found"));

        // Use the original roll number from the database
        rollNumber = student.getRollNumber();

        // 7. Check duplicate username
        if (userRepository.existsByUsername(username)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Username already exists");
        }

        // 8. Check duplicate email
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already exists");
        }

        // 9. Check existing student account
        if (userRepository.existsByRollNumber(rollNumber)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Student account already exists");
        }

        // 10. Create student account
        User user = new User();

        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setEmail(email);
        user.setFullName(student.getStudentName());
        user.setRollNumber(rollNumber);
        user.setRole("STUDENT");
        user.setEnabled(true);

        // 11. Save account into MySQL
        User savedUser;

        try {
            savedUser = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Account conflicts with an existing record");
        }

        // 12. Return response without password
        return Map.of(
                "message", "Student account created successfully",
                "id", savedUser.getId(),
                "username", savedUser.getUsername(),
                "fullName", savedUser.getFullName(),
                "email", savedUser.getEmail(),
                "rollNumber", savedUser.getRollNumber(),
                "role", savedUser.getRole(),
                "enabled", savedUser.isEnabled()
        );
    }
    public List<Map<String, Object>> getAllStudentAccounts() {

    return userRepository.findByRole("STUDENT")
            .stream()
            .map(user -> {
                Map<String, Object> account =
                        new LinkedHashMap<>();

                account.put("id", user.getId());
                account.put("username", user.getUsername());
                account.put("fullName", user.getFullName());
                account.put("email", user.getEmail());
                account.put("rollNumber", user.getRollNumber());
                account.put("role", user.getRole());
                account.put("enabled", user.isEnabled());

                return account;
            })
            .toList();
}
public Map<String, Object> resetPassword(
        Long id, ResetPasswordRequest request) {

    // 1. Validate new password
    if (request == null ||
            request.getNewPassword() == null) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "New password is required");
    }

    String newPassword = request.getNewPassword();

    if (newPassword.isBlank() ||
            newPassword.length() < 8 ||
            newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Password must contain at least 8 characters and not exceed 72 bytes");
    }

    // 2. Find student account
    User user = userRepository.findById(id)
            .filter(account -> "STUDENT".equals(account.getRole()))
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Student account not found"));

    // 3. Hash new password
    user.setPassword(passwordEncoder.encode(newPassword));

    // 4. Update database
    userRepository.save(user);

    // 5. Return success response
    return Map.of(
            "message", "Password reset successfully",
            "id", user.getId(),
            "username", user.getUsername()
    );
}
public Map<String, Object> updateAccountStatus(
        Long id, UpdateAccountStatusRequest request) {

    // 1. Validate request
    if (request == null || request.getEnabled() == null) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Account status is required");
    }

    // 2. Find student account
    User user = userRepository.findById(id)
            .filter(account -> "STUDENT".equals(account.getRole()))
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Student account not found"));

    // 3. Update account status
    user.setEnabled(request.getEnabled());

    // 4. Save into MySQL
    userRepository.save(user);

    // 5. Return response
    return Map.of(
            "message", user.isEnabled()
                    ? "Student account enabled successfully"
                    : "Student account disabled successfully",
            "id", user.getId(),
            "username", user.getUsername(),
            "enabled", user.isEnabled()
    );
}
}