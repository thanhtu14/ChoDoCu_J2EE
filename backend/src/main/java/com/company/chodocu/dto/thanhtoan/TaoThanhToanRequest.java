package com.company.chodocu.dto.thanhtoan;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TaoThanhToanRequest(@NotNull Integer idDichVu, @NotBlank String providerCode) {}
