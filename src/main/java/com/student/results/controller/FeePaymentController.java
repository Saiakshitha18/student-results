package com.student.results.controller;

import com.student.results.entity.FeePayment;
import com.student.results.service.FeePaymentService;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/payments")
@CrossOrigin(origins = "http://localhost:5173")
public class FeePaymentController {

    private final FeePaymentService feePaymentService;

    public FeePaymentController(
            FeePaymentService feePaymentService) {

        this.feePaymentService = feePaymentService;
    }

    // Get all payment records
    @GetMapping
    public List<PaymentResponse> getAllPayments() {

        return feePaymentService.getAllPayments()
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    // Get payments by student roll number
    @GetMapping("/roll/{rollNumber}")
    public List<PaymentResponse> getPaymentsByRollNumber(
            @PathVariable String rollNumber) {

        return feePaymentService
                .getPaymentsByRollNumber(rollNumber)
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    // Get payments by student fee ID
    @GetMapping("/fee/{studentFeeId}")
    public List<PaymentResponse> getPaymentsByFeeId(
            @PathVariable Long studentFeeId) {

        return feePaymentService
                .getPaymentsByStudentFeeId(studentFeeId)
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    // Record a new payment
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse makePayment(
            @RequestBody PaymentRequest request) {

        FeePayment payment = feePaymentService.makePayment(
                request.studentFeeId(),
                request.amount(),
                request.paymentMethod(),
                request.transactionReference(),
                request.remarks()
        );

        return PaymentResponse.from(payment);
    }

    // Request DTO
    public record PaymentRequest(
            Long studentFeeId,
            BigDecimal amount,
            String paymentMethod,
            String transactionReference,
            String remarks
    ) {}

    // Response DTO
    public record PaymentResponse(
            Long id,
            Long studentFeeId,
            BigDecimal amount,
            LocalDateTime paymentDate,
            String paymentMethod,
            String transactionReference,
            String remarks
    ) {

        public static PaymentResponse from(
                FeePayment payment) {

            return new PaymentResponse(
                    payment.getId(),
                    payment.getStudentFee().getId(),
                    payment.getAmount(),
                    payment.getPaymentDate(),
                    payment.getPaymentMethod(),
                    payment.getTransactionReference(),
                    payment.getRemarks()
            );
        }
    }
}