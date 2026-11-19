package com.company.chodocu.dto.baocao;

import java.time.LocalDateTime;

public record BaoCaoResponse(Integer id, Integer idBaiDang, String tieuDeBaiDang, Integer idNguoiDung,
                             String tenNguoiBaoCao, String noiDung, LocalDateTime ngayTao, String trangThai) { }
