package com.student.results.controller;

import com.student.results.dto.CreateStudentAccountRequest;
import com.student.results.dto.ResetPasswordRequest;
import com.student.results.service.StudentAccountService;
import com.student.results.dto.UpdateAccountStatusRequest;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api/admin/student-accounts")
public class StudentAccountController {

    private final StudentAccountService studentAccountService;

    public StudentAccountController(
            StudentAccountService studentAccountService) {

        this.studentAccountService = studentAccountService;
    }

    // 1. Create student account
    @PostMapping
    public ResponseEntity<Map<String, Object>> createStudentAccount(
            @RequestBody CreateStudentAccountRequest request) {

        Map<String, Object> response =
                studentAccountService.createStudentAccount(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // 2. Get all student accounts
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllStudentAccounts() {

        return ResponseEntity.ok(
                studentAccountService.getAllStudentAccounts()
        );
    }
    @PatchMapping("/{id}/reset-password")
public ResponseEntity<Map<String, Object>> resetPassword(
        @PathVariable Long id,
        @RequestBody ResetPasswordRequest request) {

    return ResponseEntity.ok(
            studentAccountService.resetPassword(id, request)
    );
}
@PatchMapping("/{id}/status")
public ResponseEntity<Map<String, Object>> updateAccountStatus(
        @PathVariable Long id,
        @RequestBody UpdateAccountStatusRequest request) {

    return ResponseEntity.ok(
            studentAccountService.updateAccountStatus(id, request)
    );
}
}