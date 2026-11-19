package com.company.chodocu.dto.yeuthich;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record YeuThichResponse(Integer id, Integer idBaiDang, String tieuDe, BigDecimal giaTien,
                               String anhDaiDien, LocalDateTime ngayTao) { }
