package com.company.chodocu.dto.thanhtoan;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ThanhToanResponse(
        Integer idThanhToan,
        Integer idMuaDichVu,
        Integer idNguoiDung,
        Integer idDichVu,
        String tenDichVu,
        BigDecimal tongTien,
        LocalDateTime ngayMua,
        LocalDateTime ngayHetHanThanhToan,
        String providerCode,
        String trangThai,
        String trangThaiMuaDichVu,
        String paymentUrl) {}
