package com.company.chodocu.dto.baidang;

import java.math.BigDecimal;

/** Tham số tìm kiếm tin công khai (tuKhoa đã gộp từ tuKhoa/q/keyword). */
public record TimKiemBaiDangRequest(Integer idDanhMuc, Integer idThanhPho, Integer idPhuongXa, String tuKhoa,
                                    BigDecimal giaTu, BigDecimal giaDen, Integer trongNgay, Boolean coThuongLuong,
                                    String sapXep, int page, int pageSize) { }
