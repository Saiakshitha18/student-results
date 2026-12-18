package com.student.results.repository;

import com.student.results.entity.FeePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeePaymentRepository
        extends JpaRepository<FeePayment, Long> {

    @Query("SELECT p FROM FeePayment p " +
           "WHERE p.studentFee.id = :studentFeeId " +
           "ORDER BY p.paymentDate DESC")
    List<FeePayment> getPaymentsByStudentFeeId(
            @Param("studentFeeId") Long studentFeeId);

    @Query("SELECT p FROM FeePayment p " +
           "WHERE p.studentFee.student.rollNumber = :rollNumber " +
           "ORDER BY p.paymentDate DESC")
    List<FeePayment> getPaymentsByRollNumber(
            @Param("rollNumber") String rollNumber);

    boolean existsByTransactionReference(
            String transactionReference);
}