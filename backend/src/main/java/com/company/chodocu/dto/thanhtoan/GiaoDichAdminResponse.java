package com.company.chodocu.dto.thanhtoan;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Thông tin thanh toán và người mua được dùng cho bảng/chi tiết quản trị. */
public record GiaoDichAdminResponse(
        Integer idThanhToan,
        Integer idMuaDichVu,
        String maGiaoDichNgoai,
        String maGiaoDichCongTT,
        String maPhanHoiCongTT,
        Integer idNguoiDung,
        String hoTenNguoiDung,
        String soDienThoai,
        String email,
        Integer idDichVu,
        String tenDichVu,
        BigDecimal tongTien,
        String tenPhuongThuc,
        LocalDateTime ngayTao,
        LocalDateTime ngayThanhToan,
        LocalDateTime ngayHetHanThanhToan,
        String trangThai,
        String trangThaiMuaDichVu) { }
