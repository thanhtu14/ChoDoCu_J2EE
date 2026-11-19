package com.company.chodocu.dto.danhmuc;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CapNhatDanhMucRequest(@NotBlank @Size(max = 255) String tenDanhMuc,
                                    @Size(max = 255) String anhDanhMuc, @NotBlank @Size(max = 50) String trangThai) { }
