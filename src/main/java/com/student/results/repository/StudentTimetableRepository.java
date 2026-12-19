package com.student.results.repository;

import com.student.results.entity.StudentTimetable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.DayOfWeek;
import java.util.List;

@Repository
public interface StudentTimetableRepository
        extends JpaRepository<StudentTimetable, Long> {

    List<StudentTimetable>
        findByCourseAndDepartmentAndSemesterAndAcademicYear(
            String course,
            String department,
            Integer semester,
            String academicYear
        );

    List<StudentTimetable>
        findByCourseAndDepartmentAndSemesterAndAcademicYearAndDayOfWeekOrderByStartTimeAsc(
            String course,
            String department,
            Integer semester,
            String academicYear,
            DayOfWeek dayOfWeek
        );

    List<StudentTimetable>
        findByAcademicYearAndDayOfWeek(
            String academicYear,
            DayOfWeek dayOfWeek
        );
}