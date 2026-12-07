package com.company.chodocu.dto.phanquyen;

import jakarta.validation.constraints.NotNull;
import java.util.Set;

public record CapNhatVaiTroNguoiDungRequest(@NotNull Set<String> vaiTro) {}
