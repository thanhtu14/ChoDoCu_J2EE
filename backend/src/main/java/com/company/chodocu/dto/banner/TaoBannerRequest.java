package com.company.chodocu.dto.banner;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaoBannerRequest(@NotBlank @Size(max = 500) String hinhAnh, @Size(max = 100) String viTri) { }
