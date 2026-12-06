package com.company.chodocu.dto.thanhtoan;

import java.math.BigDecimal;

/** Các response KPI độc lập dành cho trang giao dịch quản trị. */
public final class ThongKeThanhToanAdminResponse {
    private ThongKeThanhToanAdminResponse() { }

    public record ThanhCong(long soGiaoDich, BigDecimal tongDoanhThu, double thayDoiDoanhThuPhanTram) { }
    public record DangCho(long soGiaoDich, BigDecimal tongTienDangCho) { }
    public record ThatBaiHoanTien(long soGiaoDichThatBai, long tongGiaoDich,
                                  double tyLeThatBaiPhanTram, boolean coDuLieuHoanTien) { }
    public record CongPhoBien(String tenCong, long soGiaoDich, long tongGiaoDich,
                              double tyTrongPhanTram) { }
}
