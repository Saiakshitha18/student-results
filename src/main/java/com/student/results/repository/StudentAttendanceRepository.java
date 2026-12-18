package com.student.results.repository;

import com.student.results.entity.StudentAttendance;
import com.student.results.entity.AttendanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudentAttendanceRepository
        extends JpaRepository<StudentAttendance, Long> {

    List<StudentAttendance>
        findByStudentIdOrderByAttendanceDateDesc(Long studentId);

    List<StudentAttendance>
        findByAttendanceDate(LocalDate attendanceDate);

    List<StudentAttendance>
        findByStudentIdAndAttendanceDateBetween(
            Long studentId,
            LocalDate startDate,
            LocalDate endDate
        );

    Optional<StudentAttendance>
        findByStudentIdAndAttendanceDateAndSubject(
            Long studentId,
            LocalDate attendanceDate,
            String subject
        );

    long countByStudentId(Long studentId);

    long countByStudentIdAndStatus(
        Long studentId,
        AttendanceStatus status
    );
}