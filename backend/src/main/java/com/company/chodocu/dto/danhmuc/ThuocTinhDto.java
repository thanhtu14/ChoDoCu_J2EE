package com.company.chodocu.dto.danhmuc;

import java.util.List;

/** Thuộc tính sản phẩm hiển thị ở form đăng tin. kieuDuLieu: Text / Number / Select / Boolean. */
public record ThuocTinhDto(Integer id, String tenThuocTinh, String kieuDuLieu, List<String> luaChon,
                           boolean batBuoc, int thuTu, Integer idThuocTinhCha) { }
