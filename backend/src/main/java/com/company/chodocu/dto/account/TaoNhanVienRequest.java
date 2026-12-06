package com.company.chodocu.dto.account;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaoNhanVienRequest(
        @NotBlank @Size(max = 150) String hoTen,
        @NotBlank @Email @Size(max = 254) String email,
        @Size(max = 20) String soDienThoai,
        @NotBlank @Size(min = 8, max = 72) String matKhau,
        @NotBlank @Size(max = 256) String maVaiTro) {}
