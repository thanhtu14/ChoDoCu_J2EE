package com.company.chodocu.dto.dichvu;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record DichVuResponse(Integer id, String tenDichVu, BigDecimal gia, int thoiGianDichVu,
                             int luotDay, int luotDang, LocalDateTime ngayTao, String trangThai) { }
