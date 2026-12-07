package com.company.chodocu.dto.phanquyen;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Set;

public record TaoVaiTroRequest(
        @NotBlank @Size(max = 80) String ten,
        @NotNull Set<String> quyen) {}
