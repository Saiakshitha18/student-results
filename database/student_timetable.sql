CREATE TABLE IF NOT EXISTS student_timetable (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course VARCHAR(50) NOT NULL,
    department VARCHAR(50) NOT NULL,
    semester INT NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    day_of_week ENUM(
        'MONDAY',
        'TUESDAY',
        'WEDNESDAY',
        'THURSDAY',
        'FRIDAY',
        'SATURDAY',
        'SUNDAY'
    ) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    faculty_name VARCHAR(100) NOT NULL,
    classroom VARCHAR(50) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_timetable_time
        CHECK (end_time > start_time),

    CONSTRAINT uk_timetable_slot
        UNIQUE (
            course,
            department,
            semester,
            academic_year,
            day_of_week,
            start_time
        )
);
