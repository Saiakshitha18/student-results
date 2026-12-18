package com.student.results.repository;

import com.student.results.entity.StudentFee;
import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentFeeRepository
        extends JpaRepository<StudentFee, Long> {

    @Query("SELECT f FROM StudentFee f JOIN FETCH f.student")
    List<StudentFee> getAllFeeDetails();

    @Query("SELECT f FROM StudentFee f JOIN FETCH f.student s " +
           "WHERE s.rollNumber = :rollNumber")
    List<StudentFee> getFeesByRollNumber(
            @Param("rollNumber") String rollNumber);

    @Query("SELECT f FROM StudentFee f JOIN FETCH f.student " +
           "WHERE f.paymentStatus = :status")
    List<StudentFee> getFeesByPaymentStatus(
            @Param("status") String status);

    @Query("SELECT f FROM StudentFee f JOIN FETCH f.student " +
           "WHERE f.pendingFee > 0")
    List<StudentFee> getPendingFees();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM StudentFee f WHERE f.id = :id")
    Optional<StudentFee> findByIdForUpdate(
            @Param("id") Long id);
}
