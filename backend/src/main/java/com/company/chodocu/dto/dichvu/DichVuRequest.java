package com.company.chodocu.dto.dichvu;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record DichVuRequest(@NotBlank @Size(max = 255) String tenDichVu, @DecimalMin("0.0") BigDecimal gia,
                            @Min(0) int thoiGianDichVu, @Min(0) int luotDay, @Min(0) int luotDang) { }
