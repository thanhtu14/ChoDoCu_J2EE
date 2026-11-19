package com.company.chodocu.dto.thongbao;

import java.time.LocalDateTime;

public record ThongBaoResponse(Integer id, String tieuDe, String noiDung, LocalDateTime ngayTao, String trangThai) { }
