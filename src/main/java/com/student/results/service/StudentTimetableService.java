package com.student.results.service;

import com.student.results.dto.TimetableRequest;
import com.student.results.entity.Student;
import com.student.results.entity.StudentTimetable;
import com.student.results.repository.StudentRepository;
import com.student.results.repository.StudentTimetableRepository;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.DayOfWeek;
import java.util.List;
import java.util.Comparator;

@Service
public class StudentTimetableService {

    private final StudentTimetableRepository timetableRepository;
    private final StudentRepository studentRepository;

    public StudentTimetableService(
            StudentTimetableRepository timetableRepository,
            StudentRepository studentRepository) {

        this.timetableRepository = timetableRepository;
        this.studentRepository = studentRepository;
    }

    // Create timetable

    public StudentTimetable createTimetable(
            TimetableRequest request) {

        validateRequest(request);
        validateConflicts(request, null);

        StudentTimetable timetable = new StudentTimetable();

        copyRequest(request, timetable);

        return saveTimetable(timetable);
    }

    // Update timetable

    public StudentTimetable updateTimetable(
            Long id, TimetableRequest request) {

        StudentTimetable timetable = timetableRepository
                .findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Timetable record not found"));

        validateRequest(request);
        validateConflicts(request, id);

        copyRequest(request, timetable);

        return saveTimetable(timetable);
    }

    // Delete timetable

    public void deleteTimetable(Long id) {

        StudentTimetable timetable = timetableRepository
                .findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Timetable record not found"));

        timetableRepository.delete(timetable);
    }

    // Get all timetable records

    public List<StudentTimetable> getAllTimetables() {

        return sortTimetable(timetableRepository.findAll());
    }

    // Get timetable by academic group

    public List<StudentTimetable> getGroupTimetable(
            String course,
            String department,
            Integer semester,
            String academicYear) {

        return sortTimetable(
            timetableRepository
                .findByCourseAndDepartmentAndSemesterAndAcademicYear(
                    course,
                    department,
                    semester,
                    academicYear
                )
        );
    }

    // Get student's weekly timetable

    public List<StudentTimetable> getStudentTimetable(
            String rollNumber) {

        Student student = findStudent(rollNumber);

        return getGroupTimetable(
                student.getCourse(),
                student.getDepartment(),
                student.getSemester(),
                student.getAcademicYear()
        );
    }

    // Get student's timetable for a particular day

    public List<StudentTimetable> getStudentDailyTimetable(
            String rollNumber,
            DayOfWeek dayOfWeek) {

        Student student = findStudent(rollNumber);

        return timetableRepository
            .findByCourseAndDepartmentAndSemesterAndAcademicYearAndDayOfWeekOrderByStartTimeAsc(
                student.getCourse(),
                student.getDepartment(),
                student.getSemester(),
                student.getAcademicYear(),
                dayOfWeek
            );
    }

    private Student findStudent(String rollNumber) {

        Student student = studentRepository
            .getStudentByRollNumber(rollNumber)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Student not found"));

        if (student.getDepartment() == null ||
                student.getAcademicYear() == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Student academic profile is incomplete");
        }

        return student;
    }

    // Validate request

    private void validateRequest(TimetableRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Timetable request is required");
        }

        validateText(request.getCourse(), "Course", 50);
        validateText(request.getDepartment(), "Department", 50);
        validateText(request.getAcademicYear(), "Academic year", 20);
        validateText(request.getSubject(), "Subject", 100);
        validateText(request.getFacultyName(), "Faculty name", 100);
        validateText(request.getClassroom(), "Classroom", 50);

        if (request.getSemester() == null ||
                request.getSemester() < 1 ||
                request.getSemester() > 12) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Semester must be between 1 and 12");
        }

        if (request.getDayOfWeek() == null ||
                request.getStartTime() == null ||
                request.getEndTime() == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Day, start time and end time are required");
        }

        if (!request.getEndTime()
                .isAfter(request.getStartTime())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "End time must be after start time");
        }

        if (request.getStartTime().getNano() != 0 ||
                request.getEndTime().getNano() != 0) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Fractional seconds are not supported");
        }
    }

    private void validateText(
            String value, String field, int maxLength) {

        if (value == null ||
                value.isBlank() ||
                value.trim().length() > maxLength) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                field + " is required and must not exceed "
                    + maxLength + " characters");
        }
    }

    // Validate overlapping classes

    private void validateConflicts(
            TimetableRequest request, Long excludeId) {

        List<StudentTimetable> existingRecords =
            timetableRepository.findByAcademicYearAndDayOfWeek(
                request.getAcademicYear().trim(),
                request.getDayOfWeek()
            );

        for (StudentTimetable existing : existingRecords) {

            if (excludeId != null &&
                    excludeId.equals(existing.getId())) {
                continue;
            }

            boolean overlapping =
                request.getStartTime()
                    .isBefore(existing.getEndTime()) &&
                request.getEndTime()
                    .isAfter(existing.getStartTime());

            if (!overlapping) {
                continue;
            }

            boolean sameGroup =
                existing.getCourse().equalsIgnoreCase(
                    request.getCourse().trim()) &&
                existing.getDepartment().equalsIgnoreCase(
                    request.getDepartment().trim()) &&
                existing.getSemester().equals(
                    request.getSemester());

            if (sameGroup) {
                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Academic group already has a class at this time");
            }

            if (existing.getFacultyName().equalsIgnoreCase(
                    request.getFacultyName().trim())) {

                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Faculty is already assigned to another class");
            }

            if (existing.getClassroom().equalsIgnoreCase(
                    request.getClassroom().trim())) {

                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Classroom is already occupied");
            }
        }
    }

    private void copyRequest(
            TimetableRequest request,
            StudentTimetable timetable) {

        timetable.setCourse(request.getCourse().trim());
        timetable.setDepartment(request.getDepartment().trim());
        timetable.setSemester(request.getSemester());
        timetable.setAcademicYear(request.getAcademicYear().trim());
        timetable.setDayOfWeek(request.getDayOfWeek());
        timetable.setSubject(request.getSubject().trim());
        timetable.setFacultyName(request.getFacultyName().trim());
        timetable.setClassroom(request.getClassroom().trim());
        timetable.setStartTime(request.getStartTime());
        timetable.setEndTime(request.getEndTime());
    }

    private StudentTimetable saveTimetable(
            StudentTimetable timetable) {

        try {
            return timetableRepository.saveAndFlush(timetable);
        } catch (DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Timetable conflicts with existing data");
        }
    }

    private List<StudentTimetable> sortTimetable(
            List<StudentTimetable> records) {

        return records.stream()
            .sorted(
                Comparator
                    .comparing(StudentTimetable::getDayOfWeek)
                    .thenComparing(StudentTimetable::getStartTime)
            )
            .toList();
    }
}