package com.student.results.service;

import com.student.results.dto.AttendanceRequest;
import com.student.results.entity.StudentAttendance;
import com.student.results.entity.AttendanceStatus;
import com.student.results.repository.StudentAttendanceRepository;
import com.student.results.repository.StudentRepository;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

@Service
public class StudentAttendanceService {

    private final StudentAttendanceRepository attendanceRepository;
    private final StudentRepository studentRepository;

    public StudentAttendanceService(
            StudentAttendanceRepository attendanceRepository,
            StudentRepository studentRepository) {

        this.attendanceRepository = attendanceRepository;
        this.studentRepository = studentRepository;
    }

    // Mark student attendance
    public StudentAttendance markAttendance(
            AttendanceRequest request) {

        if (request == null ||
                request.getStudentId() == null ||
                request.getAttendanceDate() == null ||
                request.getSubject() == null ||
                request.getSubject().isBlank() ||
                request.getStatus() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Student, date, subject and status are required");
        }

        if (!studentRepository.existsById(
                request.getStudentId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Student not found");
        }

        if (request.getAttendanceDate().isAfter(
                LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Attendance cannot be marked for a future date");
        }

        String subject = request.getSubject().trim();

        if (subject.length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Subject cannot exceed 100 characters");
        }

        if (request.getRemarks() != null &&
                request.getRemarks().length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Remarks cannot exceed 255 characters");
        }

        boolean alreadyExists = attendanceRepository
                .findByStudentIdAndAttendanceDateAndSubject(
                        request.getStudentId(),
                        request.getAttendanceDate(),
                        subject)
                .isPresent();

        if (alreadyExists) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Attendance already recorded for this subject and date");
        }

        StudentAttendance attendance =
                new StudentAttendance();

        attendance.setStudentId(request.getStudentId());
        attendance.setAttendanceDate(request.getAttendanceDate());
        attendance.setSubject(subject);
        attendance.setStatus(request.getStatus());
        attendance.setRemarks(request.getRemarks());

        try {

            return attendanceRepository.saveAndFlush(attendance);

        } catch (DataIntegrityViolationException ex) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Attendance record conflicts with existing data");
        }
    }

    // Get attendance using student profile ID
    public List<StudentAttendance> getStudentAttendance(
            Long studentId) {

        if (!studentRepository.existsById(studentId)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Student not found");
        }

        return attendanceRepository
                .findByStudentIdOrderByAttendanceDateDesc(
                        studentId);
    }

    // Get daily attendance
    public List<StudentAttendance> getAttendanceByDate(
            LocalDate date) {

        return attendanceRepository.findByAttendanceDate(date);
    }

    // Calculate attendance summary
    public Map<String, Object> getAttendanceSummary(
            Long studentId) {

        List<StudentAttendance> records =
                getStudentAttendance(studentId);

        long totalClasses = records.size();

        long present = records.stream()
                .filter(record ->
                        record.getStatus() == AttendanceStatus.PRESENT)
                .count();

        long absent = records.stream()
                .filter(record ->
                        record.getStatus() == AttendanceStatus.ABSENT)
                .count();

        long leave = records.stream()
                .filter(record ->
                        record.getStatus() == AttendanceStatus.LEAVE)
                .count();

        double percentage = totalClasses == 0
                ? 0.0
                : Math.round(
                        (present * 100.0 / totalClasses) * 100.0
                  ) / 100.0;

        String attendanceStatus;

        if (totalClasses == 0) {

            attendanceStatus = "NO_RECORDS";

        } else if (percentage >= 75) {

            attendanceStatus = "GOOD";

        } else {

            attendanceStatus = "LOW_ATTENDANCE";
        }

        Map<String, Object> summary =
                new LinkedHashMap<>();

        summary.put("studentId", studentId);
        summary.put("totalClasses", totalClasses);
        summary.put("present", present);
        summary.put("absent", absent);
        summary.put("leave", leave);
        summary.put("attendancePercentage", percentage);
        summary.put("attendanceStatus", attendanceStatus);

        return summary;
    }

    // Find student profile ID using roll number
    private Long getStudentIdByRollNumber(
            String rollNumber) {

        return studentRepository
                .getStudentByRollNumber(rollNumber)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Student not found"))
                .getId();
    }

    // Get attendance using roll number
    public List<StudentAttendance> getAttendanceByRollNumber(
            String rollNumber) {

        Long studentId =
                getStudentIdByRollNumber(rollNumber);

        return getStudentAttendance(studentId);
    }

    // Get attendance summary using roll number
    public Map<String, Object> getSummaryByRollNumber(
            String rollNumber) {

        Long studentId =
                getStudentIdByRollNumber(rollNumber);

        return getAttendanceSummary(studentId);
    }
}