package com.student.results.controller;

import com.student.results.dto.TimetableRequest;
import com.student.results.entity.StudentTimetable;
import com.student.results.service.StudentTimetableService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.DayOfWeek;
import java.util.List;

@RestController
@RequestMapping("/api/timetable")
public class StudentTimetableController {

    private final StudentTimetableService timetableService;

    public StudentTimetableController(
            StudentTimetableService timetableService) {

        this.timetableService = timetableService;
    }

    // Create timetable

    @PostMapping
    public ResponseEntity<StudentTimetable> createTimetable(
            @RequestBody TimetableRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(timetableService.createTimetable(request));
    }

    // Update timetable

    @PutMapping("/{id}")
    public ResponseEntity<StudentTimetable> updateTimetable(
            @PathVariable Long id,
            @RequestBody TimetableRequest request) {

        return ResponseEntity.ok(
                timetableService.updateTimetable(id, request));
    }

    // Delete timetable

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTimetable(
            @PathVariable Long id) {

        timetableService.deleteTimetable(id);

        return ResponseEntity.noContent().build();
    }

    // Get all timetable records

    @GetMapping
    public ResponseEntity<List<StudentTimetable>>
            getAllTimetables() {

        return ResponseEntity.ok(
                timetableService.getAllTimetables());
    }

    // Get timetable by academic group

    @GetMapping("/group")
    public ResponseEntity<List<StudentTimetable>>
            getGroupTimetable(
                @RequestParam String course,
                @RequestParam String department,
                @RequestParam Integer semester,
                @RequestParam String academicYear) {

        return ResponseEntity.ok(
                timetableService.getGroupTimetable(
                    course,
                    department,
                    semester,
                    academicYear));
    }

    // Get student's weekly timetable

    @GetMapping("/roll/{rollNumber}")
    public ResponseEntity<List<StudentTimetable>>
            getStudentTimetable(
                @PathVariable String rollNumber) {

        return ResponseEntity.ok(
                timetableService.getStudentTimetable(
                    rollNumber));
    }

    // Get student's daily timetable

    @GetMapping("/roll/{rollNumber}/day/{dayOfWeek}")
    public ResponseEntity<List<StudentTimetable>>
            getStudentDailyTimetable(
                @PathVariable String rollNumber,
                @PathVariable DayOfWeek dayOfWeek) {

        return ResponseEntity.ok(
                timetableService.getStudentDailyTimetable(
                    rollNumber,
                    dayOfWeek));
    }
}