
package com.student.results.service;

import com.student.results.entity.Student;
import com.student.results.repository.StudentRepository;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class StudentService {

    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public List<Student> getAllStudents() {
        return studentRepository.getAllStudents();
    }

    public Student getStudentByRollNumber(String rollNumber) {

        return studentRepository
                .getStudentByRollNumber(rollNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student not found: " + rollNumber
                ));
    }

    public List<Student> getStudentsByYear(Integer year) {
        return studentRepository.getStudentsByYear(year);
    }

    public List<Student> getStudentsByDepartment(String department) {
        return studentRepository.getStudentsByDepartment(department);
    }
}
