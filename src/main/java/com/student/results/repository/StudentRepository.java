
package com.student.results.repository;

import com.student.results.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    @Query("SELECT s FROM Student s")
    List<Student> getAllStudents();

    @Query("SELECT s FROM Student s WHERE s.rollNumber = :rollNumber")
    Optional<Student> getStudentByRollNumber(
            @Param("rollNumber") String rollNumber);

    @Query("SELECT s FROM Student s WHERE s.studyingYear = :year")
    List<Student> getStudentsByYear(
            @Param("year") Integer year);

    @Query("SELECT s FROM Student s WHERE s.department = :department")
    List<Student> getStudentsByDepartment(
            @Param("department") String department);
}
