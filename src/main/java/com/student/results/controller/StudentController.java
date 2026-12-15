
package com.student.results.controller;

import com.student.results.entity.Student;
import com.student.results.service.StudentService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/profiles")
@CrossOrigin(origins = "http://localhost:5173")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping
    public List<Student> getAllStudents() {
        return studentService.getAllStudents();
    }

    @GetMapping("/roll/{rollNumber}")
    public Student getStudentByRollNumber(
            @PathVariable("rollNumber") String rollNumber) {
        return studentService.getStudentByRollNumber(rollNumber);
    }

    @GetMapping("/year/{year}")
    public List<Student> getStudentsByYear(
            @PathVariable("year") Integer year) {
        return studentService.getStudentsByYear(year);
    }

    @GetMapping("/department/{department}")
    public List<Student> getStudentsByDepartment(
            @PathVariable("department") String department) {
        return studentService.getStudentsByDepartment(department);
    }
}

