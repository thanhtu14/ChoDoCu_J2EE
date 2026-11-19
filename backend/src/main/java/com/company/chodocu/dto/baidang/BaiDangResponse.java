package com.company.chodocu.dto.baidang;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record BaiDangResponse(Integer id, String tieuDe, String noiDung, String tenSanPham, BigDecimal giaTien,
                              String diaChi, String diaChiChiTiet, LocalDateTime ngayDang, String trangThai,
                              Integer idNguoiDung, String tenNguoiDang, String tenDanhMuc, String tenThanhPho,
                              List<String> anhs, String maTin, String tenPhuongXa, int luotXem,
                              boolean coThuongLuong, boolean dangDay) { }
