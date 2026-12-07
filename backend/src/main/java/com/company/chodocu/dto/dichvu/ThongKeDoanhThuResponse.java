package com.company.chodocu.dto.dichvu;

import java.math.BigDecimal;
import java.util.List;

/** Các kiểu dữ liệu trả về cho thống kê doanh thu gói ở trang quản trị. */
public final class ThongKeDoanhThuResponse {
    private ThongKeDoanhThuResponse() { }

    public record SoSanhDoanhThu(BigDecimal doanhThu, BigDecimal doanhThuKyTruoc, double thayDoiPhanTram) { }
    public record SoSanhGiaTriDon(BigDecimal giaTriTrungBinh, BigDecimal giaTriTrungBinhKyTruoc,
                                  double thayDoiPhanTram, long soDon, long soDonKyTruoc) { }
    public record NguoiDungDangKy(long soNguoiMua, long tongNguoiDung, double tyLePhanTram) { }
    public record DongDoanhThuThang(int nam, int thang, BigDecimal doanhThu, long luotMua,
                                    String goiBanChay, double tangTruongPhanTram, double tyTrongPhanTram) { }
    public record BangDoanhThu(int nam, List<DongDoanhThuThang> cacThang, BigDecimal tongDoanhThu,
                               long tongLuotMua) { }
}
