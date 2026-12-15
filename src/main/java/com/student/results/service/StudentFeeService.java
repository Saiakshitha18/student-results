
package com.student.results.service;

import com.student.results.entity.StudentFee;
import com.student.results.repository.StudentFeeRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class StudentFeeService {

    private final StudentFeeRepository studentFeeRepository;

    public StudentFeeService(
            StudentFeeRepository studentFeeRepository) {

        this.studentFeeRepository = studentFeeRepository;
    }

    public List<StudentFee> getAllFeeDetails() {
        return studentFeeRepository.getAllFeeDetails();
    }

    public List<StudentFee> getFeesByRollNumber(String rollNumber) {
        return studentFeeRepository.getFeesByRollNumber(rollNumber);
    }

    public List<StudentFee> getFeesByPaymentStatus(String status) {
        return studentFeeRepository.getFeesByPaymentStatus(
                status.trim().toUpperCase(java.util.Locale.ROOT));
    }

    public List<StudentFee> getPendingFees() {
        return studentFeeRepository.getPendingFees();
    }
}
