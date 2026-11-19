package com.company.chodocu.dto.danhmuc;

import java.util.List;

public record DanhMucDto(Integer id, Integer idDanhMucCha, String tenDanhMuc, String anhDanhMuc,
                         String trangThai, List<DanhMucDto> danhMucCons) { }
