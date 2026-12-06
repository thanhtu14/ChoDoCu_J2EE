package com.company.chodocu.dto.phanquyen;

import jakarta.validation.constraints.Size;
import java.util.Set;

public record CapNhatVaiTroRequest(
        @Size(max = 80) String ten,
        Set<String> quyen) {}
