package com.student.results.service;

import com.student.results.entity.FeePayment;
import com.student.results.entity.StudentFee;
import com.student.results.repository.FeePaymentRepository;
import com.student.results.repository.StudentFeeRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class FeePaymentService {

    private final FeePaymentRepository feePaymentRepository;
    private final StudentFeeRepository studentFeeRepository;

    public FeePaymentService(
            FeePaymentRepository feePaymentRepository,
            StudentFeeRepository studentFeeRepository) {

        this.feePaymentRepository = feePaymentRepository;
        this.studentFeeRepository = studentFeeRepository;
    }

    @Transactional(readOnly = true)
    public List<FeePayment> getAllPayments() {

        return feePaymentRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<FeePayment> getPaymentsByRollNumber(
            String rollNumber) {

        return feePaymentRepository
                .getPaymentsByRollNumber(rollNumber);
    }

    @Transactional(readOnly = true)
    public List<FeePayment> getPaymentsByStudentFeeId(
            Long studentFeeId) {

        return feePaymentRepository
                .getPaymentsByStudentFeeId(studentFeeId);
    }

    @Transactional
    public FeePayment makePayment(
            Long studentFeeId,
            BigDecimal amount,
            String paymentMethod,
            String transactionReference,
            String remarks) {

        // Validate student fee ID
        if (studentFeeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Student fee ID is required");
        }

        // Validate payment amount
        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) <= 0 ||
                amount.stripTrailingZeros().scale() > 2) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid positive payment amount");
        }

        // Validate payment method
        if (paymentMethod == null ||
                paymentMethod.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment method is required");
        }

        paymentMethod = paymentMethod.trim()
                .toUpperCase(Locale.ROOT);

        if (!List.of("CASH", "UPI", "CARD",
                "BANK_TRANSFER").contains(paymentMethod)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid payment method");
        }

        // Validate transaction reference
        if (transactionReference == null ||
                transactionReference.isBlank() ||
                transactionReference.trim().length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Valid transaction reference is required");
        }

        transactionReference = transactionReference.trim();

        if (remarks != null && remarks.length() > 255) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Remarks cannot exceed 255 characters");
        }

        // Lock the student fee record
        StudentFee studentFee = studentFeeRepository
                .findByIdForUpdate(studentFeeId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Student fee record not found"));

        // Prevent duplicate payments
        if (feePaymentRepository
                .existsByTransactionReference(
                        transactionReference)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Transaction reference already exists");
        }

        // Calculate pending amount
        BigDecimal pendingAmount =
                studentFee.getTotalFee()
                        .subtract(studentFee.getPaidFee());

        // Prevent overpayment
        if (amount.compareTo(pendingAmount) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment exceeds pending fee");
        }

        // Update total paid fee
        BigDecimal updatedPaidFee =
                studentFee.getPaidFee().add(amount);

        studentFee.setPaidFee(updatedPaidFee);

        studentFeeRepository.save(studentFee);

        // Create payment history record
        FeePayment payment = new FeePayment();

        payment.setStudentFee(studentFee);
        payment.setAmount(amount);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setPaymentMethod(paymentMethod);
        payment.setTransactionReference(
                transactionReference);
        payment.setRemarks(remarks);

        return feePaymentRepository.save(payment);
    }
}