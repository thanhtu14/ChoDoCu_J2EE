package com.company.chodocu.dto.banner;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BannerThemeRequest(
        @NotBlank @Size(max = 500) String trangChuUrl,
        @NotBlank @Size(max = 500) String dichVuUrl) { }
