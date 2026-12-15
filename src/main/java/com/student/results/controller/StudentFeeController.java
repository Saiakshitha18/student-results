
package com.student.results.controller;

import com.student.results.entity.StudentFee;
import com.student.results.service.StudentFeeService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/fees")
@CrossOrigin(origins = "http://localhost:5173")
public class StudentFeeController {

    private final StudentFeeService studentFeeService;

    public StudentFeeController(
            StudentFeeService studentFeeService) {
        this.studentFeeService = studentFeeService;
    }

    @GetMapping
    public List<StudentFee> getAllFeeDetails() {
        return studentFeeService.getAllFeeDetails();
    }

    @GetMapping("/roll/{rollNumber}")
    public List<StudentFee> getFeesByRollNumber(
            @PathVariable("rollNumber") String rollNumber) {
        return studentFeeService.getFeesByRollNumber(rollNumber);
    }

    @GetMapping("/status/{status}")
    public List<StudentFee> getFeesByPaymentStatus(
            @PathVariable("status") String status) {
        return studentFeeService.getFeesByPaymentStatus(status);
    }

    @GetMapping("/pending")
    public List<StudentFee> getPendingFees() {
        return studentFeeService.getPendingFees();
    }
}

