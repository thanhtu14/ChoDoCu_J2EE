package com.company.chodocu.dto.banner;

import java.time.LocalDateTime;

public record BannerResponse(Integer id, String hinhAnh, String viTri, LocalDateTime ngaySua) { }
