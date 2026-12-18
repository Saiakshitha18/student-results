package com.student.results.controller;

import com.student.results.dto.AttendanceRequest;
import com.student.results.entity.StudentAttendance;
import com.student.results.service.StudentAttendanceService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
public class StudentAttendanceController {

    private final StudentAttendanceService attendanceService;

    public StudentAttendanceController(
            StudentAttendanceService attendanceService) {

        this.attendanceService = attendanceService;
    }

    @PostMapping
    public ResponseEntity<StudentAttendance> markAttendance(
            @RequestBody AttendanceRequest request) {

        StudentAttendance attendance =
                attendanceService.markAttendance(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(attendance);
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<StudentAttendance>>
            getStudentAttendance(@PathVariable Long studentId) {

        return ResponseEntity.ok(
                attendanceService.getStudentAttendance(studentId));
    }

    @GetMapping("/date/{date}")
    public ResponseEntity<List<StudentAttendance>>
            getAttendanceByDate(
                @PathVariable
                @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
                LocalDate date) {

        return ResponseEntity.ok(
                attendanceService.getAttendanceByDate(date));
    }

    @GetMapping("/summary/{studentId}")
    public ResponseEntity<Map<String, Object>>
            getAttendanceSummary(@PathVariable Long studentId) {

        return ResponseEntity.ok(
                attendanceService.getAttendanceSummary(studentId));
    }
    @GetMapping("/roll/{rollNumber}")
public ResponseEntity<List<StudentAttendance>>
        getAttendanceByRollNumber(
                @PathVariable String rollNumber) {

    return ResponseEntity.ok(
            attendanceService
                .getAttendanceByRollNumber(rollNumber));
}

@GetMapping("/summary/roll/{rollNumber}")
public ResponseEntity<Map<String, Object>>
        getSummaryByRollNumber(
                @PathVariable String rollNumber) {

    return ResponseEntity.ok(
            attendanceService
                .getSummaryByRollNumber(rollNumber));
}
}